import { MovieModel } from '../../models/Movie.model';
import { UserModel } from '../../models/User.model';
import type { MovieDb, MovieStatus } from '../../models/Movie.model';

export async function getMovieFromDb({ movieId }: { movieId: string }): Promise<MovieDb | null> {
  return MovieModel.findOne({ imdbCode: movieId }).lean<MovieDb>();
}

export async function saveMovieStatusInDb({
  movieId,
  status,
}: {
  movieId: string;
  status: MovieStatus;
}): Promise<void> {
  await MovieModel.updateOne({ imdbCode: movieId }, { $set: { status } }, { upsert: true }).catch(
    (error: Error) =>
      console.log(`[torrent] ${movieId}: could not save the status (${error.message})`),
  );
}

export function markMovieWatchedInDb({ movieId }: { movieId: string }): void {
  MovieModel.updateOne({ imdbCode: movieId }, { $set: { lastWatchedAt: new Date() } }).catch(
    (error: Error) =>
      console.log(`[torrent] ${movieId}: could not save lastWatchedAt (${error.message})`),
  );
}

export function markWatchedByUserInDb({
  userId,
  movieId,
}: {
  userId: string;
  movieId: string;
}): void {
  UserModel.updateOne({ _id: userId }, { $addToSet: { watchedMovies: movieId } }).catch(
    (error: Error) =>
      console.log(`[torrent] ${movieId}: could not save the watched mark (${error.message})`),
  );
}

export async function getUnwatchedMovieIdsFromDb({ before }: { before: Date }): Promise<string[]> {
  const moviesDb = await MovieModel.find(
    { lastWatchedAt: { $lt: before } },
    { imdbCode: 1 },
  ).lean();
  return moviesDb.map((movie) => movie.imdbCode);
}

export async function deleteMovieFromDb({ movieId }: { movieId: string }): Promise<void> {
  await MovieModel.deleteOne({ imdbCode: movieId });
}
