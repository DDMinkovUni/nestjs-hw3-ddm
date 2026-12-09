import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { SeatRef, SeatRefSchema } from './seat-ref.schema.js';

// One element of showings.bookings. There is no "bookings" collection any
// more: a booking always belongs to exactly one showing and lives inside it.
@Schema({ versionKey: false })
export class Booking {
  // Generated in code (new Types.ObjectId()) BEFORE the update, because the
  // same id is written into seats[].bookingId in the very same operation.
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  _id: Types.ObjectId;

  // Copy of the booked seats. seats[].bookingId stays the source of truth;
  // this copy lets us return a booking without scanning the whole hall.
  @Prop({ type: [SeatRefSchema], required: true })
  seats: SeatRef[];

  @Prop({ type: Number, required: true })
  totalPrice: number; // kopecks

  @Prop({ type: Date, required: true })
  createdAt: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
