import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { integerValidator } from '../../common/integer.validator.js';

// Collection "halls". The list of seats is NOT stored here: it's calculated
// from rows x seatsPerRow (see HallsService.getSeats).
@Schema({ collection: 'halls', versionKey: false })
export class Hall {
  // unique: true -> Mongoose creates a unique index on "name", so MongoDB
  // itself refuses a second hall with the same name (error 11000).
  @Prop({ type: String, required: true, unique: true, trim: true })
  name: string;

  @Prop({ type: Number, required: true, min: 1, validate: integerValidator })
  rows: number;

  @Prop({ type: Number, required: true, min: 1, validate: integerValidator })
  seatsPerRow: number;
}

export type HallDocument = HydratedDocument<Hall>;
export const HallSchema = SchemaFactory.createForClass(Hall);
