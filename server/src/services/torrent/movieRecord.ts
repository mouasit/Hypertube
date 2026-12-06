import { MovieModel } from '../../models/Movie.model';
import { WatchedMovieModel } from '../../models/WatchedMovie.model';
import { logTorrent } from './utils';
import type { MovieRecord, MovieStatus } from '../../models/Movie.model';

const WATCHED_WRITE_EVERY_MS: number = 60_000; // lastWatchedAt: at most 1 write per minute per movie

// movie id → the last time we wrote its lastWatchedAt (in memory: the browser sends MANY range requests)
const lastWatchedWrites: Map<string, number> = new Map();

// "userId:movieId" → the last time we saved that this user watched this movie (same trick as lastWatchedWrites)
const userWatchedWrites: Map<string, number> = new Map();

// the DB is only the register: if it is down, the movie still plays (null = "no record", the caller goes on without it)
export async function getMovieRecord({
  movieId,
}: {
  movieId: string;
}): Promise<MovieRecord | null> {
  try {
    return await MovieModel.findOne({ imdbCode: movieId }).lean<MovieRecord>();
  } catch (error) {
    logTorrent(`${movieId}: could not read the record (${getErrorMessage(error)})`);
    return null;
  }
}

// saves the movie's status. Creates the record the first time (upsert = 1 atomic step:
// 2 requests at the same time still make 1 record)
export async function saveMovieStatus({
  movieId,
  status,
}: {
  movieId: string;
  status: MovieStatus;
}): Promise<void> {
  try {
    await MovieModel.updateOne({ imdbCode: movieId }, { $set: { status } }, { upsert: true });
    logTorrent(`${movieId}: status ${status}`);
  } catch (error) {
    logTorrent(`${movieId}: could not save the status (${getErrorMessage(error)})`);
  }
}

// someone is watching: remember when. Not async on purpose: the video never waits for MongoDB
export function markMovieWatched({ movieId }: { movieId: string }): void {
  const now: number = Date.now();
  if (now - (lastWatchedWrites.get(movieId) ?? 0) < WATCHED_WRITE_EVERY_MS) return;
  lastWatchedWrites.set(movieId, now);

  MovieModel.updateOne({ imdbCode: movieId }, { $set: { lastWatchedAt: new Date(now) } }).catch(
    (error: unknown) =>
      logTorrent(`${movieId}: could not save lastWatchedAt (${getErrorMessage(error)})`),
  );
}

// this user is watching this movie: remember it for the watched mark. Not async: the video never waits
export function markWatchedByUser({ userId, movieId }: { userId: string; movieId: string }): void {
  const key: string = `${userId}:${movieId}`;
  const now: number = Date.now();
  if (now - (userWatchedWrites.get(key) ?? 0) < WATCHED_WRITE_EVERY_MS) return;
  userWatchedWrites.set(key, now);

  WatchedMovieModel.updateOne(
    { userId, imdbCode: movieId },
    { $set: { userId, imdbCode: movieId } },
    { upsert: true },
  ).catch((error: unknown) =>
    logTorrent(`${movieId}: could not save watched by ${userId} (${getErrorMessage(error)})`),
  );
}

// the movies nobody watched since this date (their imdb codes)
export async function getUnwatchedMovieIds({ before }: { before: Date }): Promise<string[]> {
  const movies = await MovieModel.find({ lastWatchedAt: { $lt: before } }, { imdbCode: 1 }).lean();
  return movies.map((movie) => movie.imdbCode);
}

export async function deleteMovieRecord({ movieId }: { movieId: string }): Promise<void> {
  await MovieModel.deleteOne({ imdbCode: movieId });
}

// every movie this user has watched (their imdb codes)
export async function getWatchedMovieCodes({ userId }: { userId: string }): Promise<string[]> {
  const watchedMovies = await WatchedMovieModel.find({ userId }, { imdbCode: 1 }).lean();
  return watchedMovies.map((watchedMovie) => watchedMovie.imdbCode);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
