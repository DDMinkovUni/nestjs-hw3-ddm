import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { integerValidator } from '../../common/integer.validator.js';

// Collection "films". _id (ObjectId) is added by MongoDB automatically.
// versionKey: false -> no "__v" field in the documents.
@Schema({ collection: 'films', versionKey: false })
export class Film {
  @Prop({ type: String, required: true, trim: true })
  title: string;

  @Prop({ type: Number, required: true, min: 1, validate: integerValidator })
  durationMinutes: number;

  @Prop({ type: Number, required: true, validate: integerValidator })
  releaseYear: number;
}

export type FilmDocument = HydratedDocument<Film>;
export const FilmSchema = SchemaFactory.createForClass(Film);
