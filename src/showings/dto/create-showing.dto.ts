import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsMongoId, IsPositive } from 'class-validator';
import { IsFutureDate } from '../../common/is-future-date.validator.js';
import {
  OBJECT_ID_EXAMPLE,
  OBJECT_ID_FORMAT_HINT,
} from '../../common/parse-object-id.pipe.js';

export class CreateShowingDto {
  // Only the format is checked here (no database needed). Whether the film
  // actually exists needs the films collection, so the service answers that.
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId of the film',
  })
  @IsMongoId({ message: `filmId must be ${OBJECT_ID_FORMAT_HINT}` })
  filmId: string;

  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId of the hall',
  })
  @IsMongoId({ message: `hallId must be ${OBJECT_ID_FORMAT_HINT}` })
  hallId: string;

  @ApiProperty({
    example: '2030-01-15T18:00:00Z',
    description: 'ISO 8601 date-time, must be in the future',
  })
  // strict: rejects dates that look right but don't exist, like 2030-02-30
  @IsISO8601(
    { strict: true },
    { message: 'startsAt must be a valid ISO 8601 date' },
  )
  @IsFutureDate()
  startsAt: string;

  @ApiProperty({
    example: 12500,
    minimum: 1,
    description: 'Ticket price in kopecks',
  })
  @IsInt({ message: 'price must be an integer number of kopecks' })
  @IsPositive()
  price: number;
}
