import { model, Schema } from 'mongoose';
import { movieStatuses } from '../constants';

export type MovieStatus = (typeof movieStatuses)[number];

export type MovieDb = {
  imdbCode: string;
  status: MovieStatus;
  lastWatchedAt: Date | null;
};

const movieSchema = new Schema<MovieDb>(
  {
    imdbCode: { type: String, required: true },
    status: { type: String, enum: movieStatuses, required: true },
    lastWatchedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

movieSchema.index({ imdbCode: 1 }, { unique: true });

export const MovieModel = model<MovieDb>('Movie', movieSchema);
