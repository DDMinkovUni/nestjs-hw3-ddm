import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../common/mongo-errors.js';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallResponseDto, HallWithSeatsDto } from './dto/hall-response.dto.js';
import { SeatDto } from './dto/seat.dto.js';
import { Hall } from './schemas/hall.schema.js';

export type HallLean = Hall & { _id: Types.ObjectId };
type HallLayout = Pick<Hall, 'rows' | 'seatsPerRow'>;

@Injectable()
export class HallsService {
  constructor(
    @InjectModel(Hall.name) private readonly hallModel: Model<Hall>,
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
  ) {}

  async create(dto: CreateHallDto): Promise<HallResponseDto> {
    const name = dto.name.trim();
    try {
      const hall = await this.hallModel.create({
        name,
        rows: dto.rows,
        seatsPerRow: dto.seatsPerRow,
      });
      return HallResponseDto.fromDocument(hall);
    } catch (error) {
      // The unique index on halls.name refuses a duplicate with error 11000.
      // No "find by name first" check: two requests could both pass it.
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(`Hall with name "${name}" already exists`);
      }
      throw error;
    }
  }

  async findAll(): Promise<HallResponseDto[]> {
    const halls = await this.hallModel
      .find()
      .sort({ name: 1 })
      .lean<HallLean[]>();
    return halls.map((h) => HallResponseDto.fromDocument(h));
  }

  async findOneWithSeats(id: string): Promise<HallWithSeatsDto> {
    const hall = await this.hallModel.findById(id).lean<HallLean>();
    if (!hall) {
      throw new NotFoundException(`Hall with id ${id} not found`);
    }
    const dto = Object.assign(
      new HallWithSeatsDto(),
      HallResponseDto.fromDocument(hall),
    );
    dto.seats = this.getSeats(hall);
    return dto;
  }

  // For ShowingsService: the hall or null (a missing hall there is a 400).
  findById(id: string): Promise<HallLean | null> {
    return this.hallModel.findById(id).lean<HallLean>();
  }

  // Pure calculation, no database: 3 rows x 5 seats -> 15 {row, seat} pairs,
  // row by row. Used for GET /halls/:id and to fill a new showing's seats.
  getSeats(hall: HallLayout): SeatDto[] {
    const seats: SeatDto[] = [];
    for (let row = 1; row <= hall.rows; row++) {
      for (let seat = 1; seat <= hall.seatsPerRow; seat++) {
        seats.push({ row, seat });
      }
    }
    return seats;
  }

  hasSeat(hall: HallLayout, row: number, seat: number): boolean {
    return (
      row >= 1 && row <= hall.rows && seat >= 1 && seat <= hall.seatsPerRow
    );
  }

  async remove(id: string): Promise<void> {
    if (!(await this.hallModel.exists({ _id: id }))) {
      throw new NotFoundException(`Hall with id ${id} not found`);
    }
    if (await this.showingModel.exists({ hall: id })) {
      throw new ConflictException(
        `Hall ${id} cannot be deleted: it is used by at least one showing`,
      );
    }
    await this.hallModel.deleteOne({ _id: id });
  }
}
