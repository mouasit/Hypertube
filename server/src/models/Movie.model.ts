import { model, Schema } from 'mongoose';

export const MOVIE_STATUSES = ['downloading', 'complete'] as const;

export type MovieStatus = (typeof MOVIE_STATUSES)[number];

// one record per movie on the server (shared by every user): is it complete, and when was it last watched
export type MovieRecord = {
  imdbCode: string; // the movie id of /stream/:movieId (tt…)
  status: MovieStatus;
  lastWatchedAt: Date | null; // the last time anyone streamed it (Day 17: delete after 1 month)
};

const movieSchema = new Schema<MovieRecord>(
  {
    imdbCode: { type: String, required: true },
    status: { type: String, enum: MOVIE_STATUSES, required: true },
    lastWatchedAt: { type: Date, default: null },
  },
  { versionKey: false }, // no __v either: only the data we use
);

// the same movie can never have 2 records
movieSchema.index({ imdbCode: 1 }, { unique: true });

export const MovieModel = model<MovieRecord>('Movie', movieSchema);
