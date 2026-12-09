// Fills the database with test data:  npm run seed
//
// Safe to run many times: every record is found by what makes it unique
// (film title, hall name, film + hall + start time) and inserted only if it
// isn't there yet ($setOnInsert in an upsert). The booking goes through the
// same atomic "all seats free?" update as the API, so a second run finds the
// seats taken and books nothing. A second run therefore creates nothing.
//
// It uses the same Mongoose schemas as the app (so the same validation and
// indexes), but connects on its own: no HTTP server is started.
import 'reflect-metadata';
import 'dotenv/config'; // loads .env into process.env
import mongoose, { Types } from 'mongoose';
import { validateEnv } from './config/env.validation.js';
import { Film, FilmSchema } from './films/schemas/film.schema.js';
import { Hall, HallSchema } from './halls/schemas/hall.schema.js';
import { Showing, ShowingSchema } from './showings/schemas/showing.schema.js';

const FILMS = [
  {
    title: 'Seed: Shadows of Forgotten Ancestors',
    durationMinutes: 97,
    releaseYear: 1965,
  },
  { title: 'Seed: The Tribe', durationMinutes: 132, releaseYear: 2014 },
];

const HALLS = [
  { name: 'Seed: Big hall', rows: 10, seatsPerRow: 12 },
  { name: 'Seed: Small hall', rows: 4, seatsPerRow: 6 },
];

// Fixed dates far in the future: fixed, so a re-run finds the same showings;
// future, so they look like real upcoming showings to the API.
const SHOWINGS = [
  { film: 0, hall: 0, startsAt: '2030-06-01T17:00:00.000Z', price: 15000 },
  { film: 1, hall: 1, startsAt: '2030-06-02T10:00:00.000Z', price: 9000 },
  { film: 0, hall: 1, startsAt: '2030-06-03T19:30:00.000Z', price: 17500 },
  { film: 1, hall: 0, startsAt: '2030-06-04T15:00:00.000Z', price: 12500 },
];

// One booking: two seats on the first showing.
const BOOKING = {
  showing: 0,
  seats: [
    { row: 5, seat: 6 },
    { row: 5, seat: 7 },
  ],
};

// Same validation as the app: a missing MONGODB_URI stops the seed too.
const env = validateEnv(process.env);

const FilmModel = mongoose.model(Film.name, FilmSchema);
const HallModel = mongoose.model(Hall.name, HallSchema);
const ShowingModel = mongoose.model(Showing.name, ShowingSchema);

// Upsert = "update, or insert if nothing matches". With only $setOnInsert,
// an existing document is left untouched. rawResult tells us which happened.
async function upsert<T>(
  model: mongoose.Model<T>,
  key: Record<string, unknown>,
  data: Record<string, unknown>,
): Promise<{ id: Types.ObjectId; created: boolean }> {
  const res = await model.findOneAndUpdate(
    key,
    { $setOnInsert: data },
    {
      upsert: true,
      returnDocument: 'after',
      runValidators: true,
      includeResultMetadata: true,
    },
  );
  return {
    id: res.value!._id as Types.ObjectId,
    created: !res.lastErrorObject?.updatedExisting,
  };
}

async function seed(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI);
  // Build the indexes from the schemas (unique hall name, etc.) before
  // writing, so the seed also works on a completely empty database.
  await Promise.all([FilmModel.init(), HallModel.init(), ShowingModel.init()]);

  const counts = { films: 0, halls: 0, showings: 0, bookings: 0 };

  const filmIds: Types.ObjectId[] = [];
  for (const f of FILMS) {
    const { id, created } = await upsert(FilmModel, { title: f.title }, f);
    filmIds.push(id);
    counts.films += Number(created);
  }

  const halls: { id: Types.ObjectId; rows: number; seatsPerRow: number }[] = [];
  for (const h of HALLS) {
    const { id, created } = await upsert(HallModel, { name: h.name }, h);
    halls.push({ id, rows: h.rows, seatsPerRow: h.seatsPerRow });
    counts.halls += Number(created);
  }

  const showings: { id: Types.ObjectId; price: number }[] = [];
  for (const s of SHOWINGS) {
    const hall = halls[s.hall];
    // Unfold the hall into seats, exactly like ShowingsService.create.
    const seats = [];
    for (let row = 1; row <= hall.rows; row++) {
      for (let seat = 1; seat <= hall.seatsPerRow; seat++) {
        seats.push({ row, seat, bookingId: null });
      }
    }
    const key = {
      film: filmIds[s.film],
      hall: hall.id,
      startsAt: new Date(s.startsAt),
    };
    const { id, created } = await upsert(ShowingModel, key, {
      ...key,
      price: s.price,
      seats,
      bookings: [],
    });
    showings.push({ id, price: s.price });
    counts.showings += Number(created);
  }

  // The booking: the same single atomic update as BookingsService.create.
  const showing = showings[BOOKING.showing];
  const bookingId = new Types.ObjectId();
  const result = await ShowingModel.updateOne(
    {
      _id: showing.id,
      $and: BOOKING.seats.map((s) => ({
        seats: { $elemMatch: { row: s.row, seat: s.seat, bookingId: null } },
      })),
    },
    {
      $set: { 'seats.$[target].bookingId': bookingId },
      $push: {
        bookings: {
          _id: bookingId,
          seats: BOOKING.seats,
          totalPrice: showing.price * BOOKING.seats.length,
          createdAt: new Date(),
        },
      },
    },
    {
      arrayFilters: [
        {
          $or: BOOKING.seats.map((s) => ({
            'target.row': s.row,
            'target.seat': s.seat,
          })),
        },
      ],
    },
  );
  // 0 = the seats are already taken = the booking exists from an earlier run.
  counts.bookings += result.matchedCount;

  console.log(
    `Seed finished. Created: ${counts.films} films, ${counts.halls} halls, ` +
      `${counts.showings} showings, ${counts.bookings} bookings ` +
      `(0 everywhere = data was already there).`,
  );
}

seed()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
