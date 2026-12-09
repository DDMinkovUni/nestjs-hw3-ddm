import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { OBJECT_ID_EXAMPLE } from '../../common/parse-object-id.pipe.js';
import { SeatDto } from '../../halls/dto/seat.dto.js';
import type { Booking } from '../../showings/schemas/booking.schema.js';

// What the API returns for a booking. In the database it's an element of
// showings.bookings; showingId comes from the showing document around it.
export class BookingResponseDto {
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId as string',
  })
  id: string;

  @ApiProperty({ example: OBJECT_ID_EXAMPLE })
  showingId: string;

  @ApiProperty({ type: [SeatDto] })
  seats: SeatDto[];

  @ApiProperty({
    example: 25000,
    description: 'showing price x number of seats, in kopecks',
  })
  totalPrice: number;

  @ApiProperty({ example: '2030-01-10T12:00:00.000Z' })
  createdAt: string;

  static fromEmbedded(
    booking: Booking,
    showingId: Types.ObjectId | string,
  ): BookingResponseDto {
    const dto = new BookingResponseDto();
    dto.id = booking._id.toString();
    dto.showingId = showingId.toString();
    dto.seats = booking.seats
      .map((s) => ({ row: s.row, seat: s.seat }))
      .sort((a, b) => a.row - b.row || a.seat - b.seat);
    dto.totalPrice = booking.totalPrice;
    dto.createdAt = booking.createdAt.toISOString();
    return dto;
  }
}
