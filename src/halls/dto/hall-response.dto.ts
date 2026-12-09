import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { OBJECT_ID_EXAMPLE } from '../../common/parse-object-id.pipe.js';
import type { Hall } from '../schemas/hall.schema.js';
import { SeatDto } from './seat.dto.js';

export class HallResponseDto {
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId as string',
  })
  id: string;

  @ApiProperty({ example: 'Red hall', description: 'Unique across all halls' })
  name: string;

  @ApiProperty({ example: 3 })
  rows: number;

  @ApiProperty({ example: 5 })
  seatsPerRow: number;

  static fromDocument(doc: Hall & { _id: Types.ObjectId }): HallResponseDto {
    const dto = new HallResponseDto();
    dto.id = doc._id.toString();
    dto.name = doc.name;
    dto.rows = doc.rows;
    dto.seatsPerRow = doc.seatsPerRow;
    return dto;
  }
}

// Response of GET /halls/:id: the hall plus its calculated seats.
export class HallWithSeatsDto extends HallResponseDto {
  @ApiProperty({
    type: [SeatDto],
    description: 'rows x seatsPerRow elements, row by row',
  })
  seats: SeatDto[];
}
