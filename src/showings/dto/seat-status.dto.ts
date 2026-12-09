import { ApiProperty } from '@nestjs/swagger';
import { SeatDto } from '../../halls/dto/seat.dto.js';
import type { ShowingSeat } from '../schemas/showing-seat.schema.js';

// One element of GET /showings/:id/seats.
export class SeatStatusDto extends SeatDto {
  @ApiProperty({ example: false })
  isBooked: boolean;

  static fromSeat(seat: ShowingSeat): SeatStatusDto {
    const dto = new SeatStatusDto();
    dto.row = seat.row;
    dto.seat = seat.seat;
    dto.isBooked = seat.bookingId != null; // computed from bookingId
    return dto;
  }
}
