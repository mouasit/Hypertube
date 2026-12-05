import { model, Schema, Types } from 'mongoose';

// one entry per user and movie: "this user has watched this movie" (for the watched mark on the cards)
export type WatchedMovie = {
  userId: Types.ObjectId;
  imdbCode: string;
};

const watchedMovieSchema = new Schema<WatchedMovie>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    imdbCode: { type: String, required: true },
  },
  { versionKey: false },
);

// the same user + movie can never have 2 entries
watchedMovieSchema.index({ userId: 1, imdbCode: 1 }, { unique: true });

export const WatchedMovieModel = model<WatchedMovie>('WatchedMovie', watchedMovieSchema);
