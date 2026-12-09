import { Module } from '@nestjs/common';
import { HallsModule } from '../halls/halls.module.js';
import { ShowingsModule } from '../showings/showings.module.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

// No model of its own: bookings are stored inside showing documents.
// ShowingsModule exports MongooseModule, which brings the Showing model.
@Module({
  imports: [ShowingsModule, HallsModule],
  controllers: [BookingsController],
  providers: [BookingsService],
})
export class BookingsModule {}
