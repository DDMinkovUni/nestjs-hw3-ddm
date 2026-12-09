import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

// A {row, seat} pair inside a booking (bookings[].seats).
// _id: false -> these tiny subdocuments don't get their own ObjectId.
@Schema({ _id: false, versionKey: false })
export class SeatRef {
  @Prop({ type: Number, required: true })
  row: number;

  @Prop({ type: Number, required: true })
  seat: number;
}

export const SeatRefSchema = SchemaFactory.createForClass(SeatRef);
