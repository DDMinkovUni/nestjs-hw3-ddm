import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { FilmResponseDto } from './dto/film-response.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './schemas/film.schema.js';

type FilmLean = Film & { _id: Types.ObjectId };

@Injectable()
export class FilmsService {
  constructor(
    @InjectModel(Film.name) private readonly filmModel: Model<Film>,
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
  ) {}

  async create(dto: CreateFilmDto): Promise<FilmResponseDto> {
    const film = await this.filmModel.create({
      title: dto.title,
      durationMinutes: dto.durationMinutes,
      releaseYear: dto.releaseYear,
    });
    return FilmResponseDto.fromDocument(film);
  }

  async findAll(): Promise<FilmResponseDto[]> {
    // lean(): plain JS objects instead of full Mongoose documents. Faster,
    // and we only read them to build the response.
    const films = await this.filmModel
      .find()
      .sort({ title: 1 })
      .lean<FilmLean[]>();
    return films.map((f) => FilmResponseDto.fromDocument(f));
  }

  async findOne(id: string): Promise<FilmResponseDto> {
    const film = await this.filmModel.findById(id).lean<FilmLean>();
    if (!film) {
      throw new NotFoundException(`Film with id ${id} not found`);
    }
    return FilmResponseDto.fromDocument(film);
  }

  // For other modules: true/false instead of 404.
  // ShowingsService needs that because a missing film there is a 400.
  async exists(id: string): Promise<boolean> {
    return (await this.filmModel.exists({ _id: id })) !== null;
  }

  async update(id: string, dto: UpdateFilmDto): Promise<FilmResponseDto> {
    // Only the fields the client actually sent. With TS class fields, an
    // absent property can still exist on the DTO object as undefined.
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    // One query: find by id, $set the fields, return the document AFTER the
    // update. runValidators: re-check schema rules (required, min, integer)
    // for the changed fields; updates skip them by default.
    const film = await this.filmModel
      .findByIdAndUpdate(
        id,
        { $set: changes },
        { returnDocument: 'after', runValidators: true },
      )
      .lean<FilmLean>();
    if (!film) {
      throw new NotFoundException(`Film with id ${id} not found`);
    }
    return FilmResponseDto.fromDocument(film);
  }

  async remove(id: string): Promise<void> {
    // No foreign keys in MongoDB: the service itself checks for showings
    // that reference this film before deleting it.
    if (!(await this.filmModel.exists({ _id: id }))) {
      throw new NotFoundException(`Film with id ${id} not found`);
    }
    if (await this.showingModel.exists({ film: id })) {
      throw new ConflictException(
        `Film ${id} cannot be deleted: it is used by at least one showing`,
      );
    }
    await this.filmModel.deleteOne({ _id: id });
  }
}
