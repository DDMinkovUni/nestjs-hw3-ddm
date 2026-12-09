import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { PaginatedShowingsDto } from './dto/paginated-showings.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';
import { ShowingResponseDto } from './dto/showing-response.dto.js';
import { PopulatedShowing, ShowingViewDto } from './dto/showing-view.dto.js';
import { ShowingsQueryDto } from './dto/showings-query.dto.js';
import { ShowingSeat } from './schemas/showing-seat.schema.js';
import { Showing } from './schemas/showing.schema.js';

// Fields every "showing without its arrays" query selects.
const SHOWING_FIELDS = 'film hall startsAt price';

export interface ShowingForBooking {
  _id: Types.ObjectId;
  price: number;
  hall: {
    _id: Types.ObjectId;
    name: string;
    rows: number;
    seatsPerRow: number;
  };
}

@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(dto: CreateShowingDto): Promise<ShowingResponseDto> {
    // Unknown film/hall in the BODY is 400 (bad input), not 404.
    if (!(await this.filmsService.exists(dto.filmId))) {
      throw new BadRequestException(`Film with id ${dto.filmId} not found`);
    }
    const hall = await this.hallsService.findById(dto.hallId);
    if (!hall) {
      throw new BadRequestException(`Hall with id ${dto.hallId} not found`);
    }

    // Unfold the hall layout into the seats array: 3 rows x 5 seats ->
    // 15 elements, all free (bookingId: null). bookings starts empty.
    const seats: ShowingSeat[] = this.hallsService
      .getSeats(hall)
      .map(({ row, seat }) => ({ row, seat, bookingId: null }));

    const showing = await this.showingModel.create({
      film: new Types.ObjectId(dto.filmId),
      hall: hall._id,
      startsAt: new Date(dto.startsAt),
      price: dto.price,
      seats,
      bookings: [],
    });
    // The DTO copies only the scalar fields: seats/bookings are not returned.
    return ShowingResponseDto.fromDocument(showing);
  }

  // Filtering, sorting and paging all happen in the database.
  // We never load every showing and cut the array in JS.
  async findAll(query: ShowingsQueryDto): Promise<PaginatedShowingsDto> {
    const { filmId, date, page, limit, sort } = query;

    const filter: QueryFilter<Showing> = {};
    if (filmId) {
      filter.film = new Types.ObjectId(filmId);
    }
    if (date) {
      // "Starts on 2030-01-15" = from 2030-01-15 00:00 (incl.) to
      // 2030-01-16 00:00 (excl.), UTC. A range can use the startsAt index.
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      filter.startsAt = { $gte: dayStart, $lt: nextDay };
    }

    const direction = sort === 'desc' ? -1 : 1;

    // Two queries in parallel: this page of documents, and how many
    // documents match the same filter in total (for "total").
    const [showings, total] = await Promise.all([
      this.showingModel
        .find(filter)
        .select(SHOWING_FIELDS) // seats/bookings never leave the database
        // Same start time -> by _id, so the order is stable between pages.
        .sort({ startsAt: direction, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('film', 'title') // only the title of the film
        .populate('hall', 'name') // only the name of the hall
        .lean<PopulatedShowing[]>(),
      this.showingModel.countDocuments(filter),
    ]);

    return {
      items: showings.map((s) => ShowingViewDto.fromPopulated(s)),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string): Promise<ShowingViewDto> {
    const showing = await this.showingModel
      .findById(id)
      .select(SHOWING_FIELDS)
      .populate('film', 'title')
      .populate('hall', 'name')
      .lean<PopulatedShowing>();
    if (!showing) {
      throw new NotFoundException(`Showing with id ${id} not found`);
    }
    return ShowingViewDto.fromPopulated(showing);
  }

  async getSeatMap(id: string): Promise<SeatStatusDto[]> {
    // Only the seats array is read; the list is already in row order
    // because it was built that way when the showing was created.
    const showing = await this.showingModel
      .findById(id)
      .select('seats')
      .lean<{ seats: ShowingSeat[] }>();
    if (!showing) {
      throw new NotFoundException(`Showing with id ${id} not found`);
    }
    return showing.seats.map((s) => SeatStatusDto.fromSeat(s));
  }

  // For BookingsService: what's needed BEFORE the booking update — the price
  // (for totalPrice) and the hall layout (for the bounds check) — or 404.
  // The seats array is NOT read: occupancy is checked by the update itself.
  async findForBooking(id: string): Promise<ShowingForBooking> {
    const showing = await this.showingModel
      .findById(id)
      .select('price hall')
      .populate('hall', 'name rows seatsPerRow')
      .lean<ShowingForBooking & { hall: ShowingForBooking['hall'] | null }>();
    if (!showing) {
      throw new NotFoundException(`Showing with id ${id} not found`);
    }
    if (!showing.hall) {
      throw new Error(`Showing ${id} references a missing hall`);
    }
    return showing as ShowingForBooking;
  }
}
