import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { OBJECT_ID_EXAMPLE } from '../../common/parse-object-id.pipe.js';
import type { Film } from '../schemas/film.schema.js';

// What the API returns for a film. The document's _id (an ObjectId) becomes
// a plain string "id"; nothing Mongo-specific reaches the client.
export class FilmResponseDto {
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId as string',
  })
  id: string;

  @ApiProperty({ example: 'Dune: Part Two' })
  title: string;

  @ApiProperty({ example: 166, description: 'Length in minutes' })
  durationMinutes: number;

  @ApiProperty({ example: 2024 })
  releaseYear: number;

  static fromDocument(doc: Film & { _id: Types.ObjectId }): FilmResponseDto {
    const dto = new FilmResponseDto();
    dto.id = doc._id.toString();
    dto.title = doc.title;
    dto.durationMinutes = doc.durationMinutes;
    dto.releaseYear = doc.releaseYear;
    return dto;
  }
}
