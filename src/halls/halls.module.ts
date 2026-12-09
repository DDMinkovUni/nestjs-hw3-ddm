import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Showing, ShowingSchema } from '../showings/schemas/showing.schema.js';
import { HallsController } from './halls.controller.js';
import { HallsService } from './halls.service.js';
import { Hall, HallSchema } from './schemas/hall.schema.js';

@Module({
  imports: [
    // Showing is registered for the same reason as in FilmsModule: the 409
    // "hall is used by a showing" check is a query, not a foreign key.
    MongooseModule.forFeature([
      { name: Hall.name, schema: HallSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  controllers: [HallsController],
  providers: [HallsService],
  exports: [HallsService],
})
export class HallsModule {}
