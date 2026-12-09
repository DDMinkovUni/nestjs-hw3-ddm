import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Showing, ShowingSchema } from '../showings/schemas/showing.schema.js';
import { FilmsController } from './films.controller.js';
import { FilmsService } from './films.service.js';
import { Film, FilmSchema } from './schemas/film.schema.js';

@Module({
  imports: [
    // forFeature registers the models in this module, so FilmsService can
    // inject them with @InjectModel(...).
    // Showing is here too: MongoDB has no foreign keys, so "is this film
    // used by a showing?" (409 on delete) is a query FilmsService runs itself.
    MongooseModule.forFeature([
      { name: Film.name, schema: FilmSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  controllers: [FilmsController],
  providers: [FilmsService],
  exports: [FilmsService],
})
export class FilmsModule {}
