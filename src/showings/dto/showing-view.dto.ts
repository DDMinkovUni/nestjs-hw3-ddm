import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { OBJECT_ID_EXAMPLE } from '../../common/parse-object-id.pipe.js';

// A showing after populate('film') and populate('hall'): the references
// are replaced by the documents, of which we only selected title / name.
export interface PopulatedShowing {
  _id: Types.ObjectId;
  film: { _id: Types.ObjectId; title: string } | null;
  hall: { _id: Types.ObjectId; name: string } | null;
  startsAt: Date;
  price: number;
}

// One showing as GET /showings and GET /showings/:id return it:
// the film title and hall name instead of their ids.
export class ShowingViewDto {
  @ApiProperty({
    example: OBJECT_ID_EXAMPLE,
    description: 'ObjectId as string',
  })
  id: string;

  @ApiProperty({ example: 'Dune: Part Two' })
  filmTitle: string;

  @ApiProperty({ example: 'Red hall' })
  hallName: string;

  @ApiProperty({ example: '2030-01-15T18:00:00.000Z' })
  startsAt: string;

  @ApiProperty({ example: 12500, description: 'Kopecks' })
  price: number;

  static fromPopulated(doc: PopulatedShowing): ShowingViewDto {
    // film/hall can't be deleted while a showing uses them, so populate
    // always finds them. If data was broken by hand, fail loudly (500).
    if (!doc.film || !doc.hall) {
      throw new Error(`Showing ${doc._id.toString()} has a dangling reference`);
    }
    const dto = new ShowingViewDto();
    dto.id = doc._id.toString();
    dto.filmTitle = doc.film.title;
    dto.hallName = doc.hall.name;
    dto.startsAt = doc.startsAt.toISOString();
    dto.price = doc.price;
    return dto;
  }
}
