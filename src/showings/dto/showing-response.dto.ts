import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { OBJECT_ID_EXAMPLE } from '../../common/parse-object-id.pipe.js';

// Response of POST /showings. The seats and bookings arrays stay in the
// database; the client never gets them here.
export class ShowingResponseDto {
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId as string',
  })
  id: string;

  @ApiProperty({ example: OBJECT_ID_EXAMPLE })
  filmId: string;

  @ApiProperty({ example: OBJECT_ID_EXAMPLE })
  hallId: string;

  @ApiProperty({ example: '2030-01-15T18:00:00.000Z' })
  startsAt: string;

  @ApiProperty({ example: 12500, description: 'Ticket price in kopecks' })
  price: number;

  static fromDocument(doc: {
    _id: Types.ObjectId;
    film: Types.ObjectId;
    hall: Types.ObjectId;
    startsAt: Date;
    price: number;
  }): ShowingResponseDto {
    const dto = new ShowingResponseDto();
    dto.id = doc._id.toString();
    dto.filmId = doc.film.toString();
    dto.hallId = doc.hall.toString();
    dto.startsAt = doc.startsAt.toISOString();
    dto.price = doc.price;
    return dto;
  }
}
