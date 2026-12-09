import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';

// One element of showings.seats: one physical seat of the hall on this
// showing. The array is filled once, when the showing is created.
//
// bookingId is THE source of truth about occupancy:
//   null      -> the seat is free
//   ObjectId  -> the _id of the element in showings.bookings that took it
@Schema({ _id: false, versionKey: false })
export class ShowingSeat {
  @Prop({ type: Number, required: true })
  row: number;

  @Prop({ type: Number, required: true })
  seat: number;

  // A union type can't be inferred from TypeScript metadata, so the
  // Mongoose type is given explicitly.
  @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
  bookingId: Types.ObjectId | null;
}

export const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);
