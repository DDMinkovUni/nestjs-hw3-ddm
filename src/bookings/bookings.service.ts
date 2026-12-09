import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { HallsService } from '../halls/halls.service.js';
import { Booking } from '../showings/schemas/booking.schema.js';
import { Showing } from '../showings/schemas/showing.schema.js';
import { ShowingsService } from '../showings/showings.service.js';
import { BookingResponseDto } from './dto/booking-response.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

const seatKey = (s: { row: number; seat: number }) => `${s.row}:${s.seat}`;

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  // Bookings live in many showing documents; the aggregation pipeline
  // collects them in the database: one output document per booking.
  async findAll(): Promise<BookingResponseDto[]> {
    const pipeline: PipelineStage[] = [
      { $match: { 'bookings.0': { $exists: true } } }, // skip showings without bookings
      { $project: { bookings: 1 } },
      { $unwind: '$bookings' },
      { $sort: { 'bookings.createdAt': 1, 'bookings._id': 1 } },
      { $project: { _id: 0, showingId: '$_id', booking: '$bookings' } },
    ];
    const rows = await this.showingModel.aggregate<{
      showingId: Types.ObjectId;
      booking: Booking;
    }>(pipeline);
    return rows.map((r) =>
      BookingResponseDto.fromEmbedded(r.booking, r.showingId),
    );
  }

  async findByShowing(showingId: string): Promise<BookingResponseDto[]> {
    const showing = await this.showingModel
      .findById(showingId)
      .select('bookings')
      .lean<{ _id: Types.ObjectId; bookings: Booking[] }>();
    if (!showing) {
      throw new NotFoundException(`Showing with id ${showingId} not found`);
    }
    return showing.bookings.map((b) =>
      BookingResponseDto.fromEmbedded(b, showing._id),
    );
  }

  async create(
    showingId: string,
    dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    // 1) The showing exists (404), plus its price and hall layout.
    const showing = await this.showingsService.findForBooking(showingId);
    const hall = showing.hall;

    // 2) Every seat must exist in the hall -> 400.
    //    Must happen BEFORE the update: the update filter can't tell a seat
    //    that doesn't exist from a seat that is taken, so without this check
    //    row 99 would come back as 409 instead of 400.
    const outside = dto.seats.filter(
      (s) => !this.hallsService.hasSeat(hall, s.row, s.seat),
    );
    if (outside.length > 0) {
      const list = outside.map((s) => `row ${s.row} seat ${s.seat}`).join(', ');
      throw new BadRequestException(
        `Seats not in hall "${hall.name}" (${hall.rows} rows x ${hall.seatsPerRow} seats): ${list}`,
      );
    }

    // 3) No seat twice -> 400. CreateBookingDto (@ArrayUnique) already
    //    rejects this; repeated here because the update below DEPENDS on it:
    //    two identical $elemMatch conditions are satisfied by ONE free seat,
    //    so a duplicate would be booked "twice" and charged double.
    if (new Set(dto.seats.map(seatKey)).size !== dto.seats.length) {
      throw new BadRequestException(
        'seats must not contain the same seat twice',
      );
    }

    // 4) ONE atomic update of ONE document. No read-check-write: between a
    //    read and a write another request could take the same seat.
    //
    //    The id is made here, before the update, because the same value goes
    //    into seats[].bookingId ($set) AND into the new booking ($push).
    const bookingId = new Types.ObjectId();
    const seats = dto.seats.map((s) => ({ row: s.row, seat: s.seat }));
    const booking: Booking = {
      _id: bookingId,
      seats,
      totalPrice: showing.price * seats.length, // exact: integer kopecks
      createdAt: new Date(),
    };

    const result = await this.showingModel.updateOne(
      // FILTER: this showing AND, for every requested seat, an element of
      // seats with that row/seat whose bookingId is null (= free).
      // If even one seat is taken, the document doesn't match at all.
      {
        _id: showing._id,
        $and: seats.map((s) => ({
          seats: { $elemMatch: { row: s.row, seat: s.seat, bookingId: null } },
        })),
      },
      // UPDATE: both changes are applied together, or not at all.
      {
        // seats.$[target] = every element matching the "target" filter below
        $set: { 'seats.$[target].bookingId': bookingId },
        $push: { bookings: booking },
      },
      // "target" = an element that is ANY of the requested seats. $or is
      // needed because one element can't be row 2 seat 3 AND row 2 seat 4.
      {
        arrayFilters: [
          {
            $or: seats.map((s) => ({
              'target.row': s.row,
              'target.seat': s.seat,
            })),
          },
        ],
      },
    );

    // matchedCount, not modifiedCount: we need "did the filter match".
    // The showing exists, the seats are inside the hall and unique (all
    // checked above), so 0 here can only mean "a seat is already taken".
    if (result.matchedCount === 0) {
      throw new ConflictException(
        'One or more of the requested seats are already booked for this showing',
      );
    }

    return BookingResponseDto.fromEmbedded(booking, showing._id);
  }

  async remove(id: string): Promise<void> {
    const bookingId = new Types.ObjectId(id);
    // The booking id doesn't say which showing it's in, so the filter finds
    // the showing BY the nested element (index on bookings._id).
    // One update: free its seats and remove the booking element together.
    const result = await this.showingModel.updateOne(
      { 'bookings._id': bookingId },
      {
        $set: { 'seats.$[target].bookingId': null },
        $pull: { bookings: { _id: bookingId } },
      },
      // Every seat of this booking carries the same bookingId: no $or needed.
      { arrayFilters: [{ 'target.bookingId': bookingId }] },
    );
    if (result.matchedCount === 0) {
      throw new NotFoundException(`Booking with id ${id} not found`);
    }
  }
}
