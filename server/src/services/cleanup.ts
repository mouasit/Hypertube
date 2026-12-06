import { env } from '../config/env';
import { releaseEngine } from './torrent/manager';
import { deleteMovieRecord, getUnwatchedMovieIds } from './torrent/movieRecord';
import { isImdbCode } from './torrent/movieTorrent';
import { deleteMovieFiles } from './torrent/storage';

const DAY_MS: number = 24 * 60 * 60 * 1000;
const CLEANUP_EVERY_MS: number = DAY_MS; // once a day

// once now (a server restarted every day would otherwise never clean), then once a day
export function startCleanup(): void {
  deleteUnwatchedMovies();
  setInterval(deleteUnwatchedMovies, CLEANUP_EVERY_MS);
}

// every movie nobody watched for CLEANUP_AFTER_DAYS: files + DB record deleted.
// The users' "watched" marks stay: they did watch it. Playing it again just downloads it again
async function deleteUnwatchedMovies(): Promise<void> {
  try {
    const before: Date = new Date(Date.now() - env.CLEANUP_AFTER_DAYS * DAY_MS);
    const movieIds: string[] = await getUnwatchedMovieIds({ before });

    for (const movieId of movieIds) {
      if (!isImdbCode({ movieId })) continue; // the path is built from it: only tt + digits
      if (!(await releaseEngine({ movieId }))) {
        logCleanup(`${movieId} kept (still downloading)`);
        continue;
      }
      await deleteMovieFiles({ movieId });
      await deleteMovieRecord({ movieId });
      logCleanup(`${movieId} deleted (not watched for ${env.CLEANUP_AFTER_DAYS} days)`);
    }
  } catch (error) {
    // never crash the server: the next run tries again
    logCleanup(`failed (${error instanceof Error ? error.message : String(error)})`);
  }
}

function logCleanup(message: string): void {
  console.log(`[cleanup] ${message}`);
}
