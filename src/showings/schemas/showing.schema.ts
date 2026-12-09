import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { integerValidator } from '../../common/integer.validator.js';
import { Booking, BookingSchema } from './booking.schema.js';
import { ShowingSeat, ShowingSeatSchema } from './showing-seat.schema.js';

// Collection "showings". Each document carries its seats AND its bookings,
// so a booking (take seats + store the booking) is a single-document update,
// which MongoDB applies atomically without a transaction.
//
// Bounded growth: seats = hall size (hundreds), bookings <= seats. The
// document can never grow without limit, so embedding is safe here.
@Schema({ collection: 'showings', versionKey: false })
export class Showing {
  // ref: 'Film' -> populate('film') replaces the ObjectId with the film doc.
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Film', required: true })
  film: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Hall', required: true })
  hall: Types.ObjectId;

  @Prop({ type: Date, required: true })
  startsAt: Date;

  @Prop({ type: Number, required: true, min: 1, validate: integerValidator })
  price: number; // kopecks: 125 UAH -> 12500

  @Prop({ type: [ShowingSeatSchema], default: [] })
  seats: ShowingSeat[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings: Booking[];
}

export type ShowingDocument = HydratedDocument<Showing>;
export const ShowingSchema = SchemaFactory.createForClass(Showing);

// GET /showings sorts by startsAt, then _id (stable order between pages).
ShowingSchema.index({ startsAt: 1, _id: 1 });
// GET /showings?filmId=... and the "film is used by a showing" check.
ShowingSchema.index({ film: 1, startsAt: 1 });
// The "hall is used by a showing" check.
ShowingSchema.index({ hall: 1 });
// DELETE /bookings/:id finds the showing by a nested booking id.
// A multikey index: one entry per element of the bookings array.
ShowingSchema.index({ 'bookings._id': 1 });
