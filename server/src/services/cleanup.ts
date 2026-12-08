import { env } from '../config/env';
import { cleanupEveryMs, dayMs } from '../constants';
import { releaseEngine } from './torrent/manager';
import { deleteMovieFromDb, getUnwatchedMovieIdsFromDb } from './torrent/movieDb';
import { deleteMovieFiles } from './torrent/storage';
import { isImdbCode } from './torrent/torrentFile';

export function startCleanup(): void {
  deleteUnwatchedMovies();
  setInterval(deleteUnwatchedMovies, cleanupEveryMs);
}

async function deleteUnwatchedMovies(): Promise<void> {
  try {
    const before: Date = new Date(Date.now() - env.CLEANUP_AFTER_DAYS * dayMs);
    const movieIds: string[] = await getUnwatchedMovieIdsFromDb({ before });

    for (const movieId of movieIds) {
      if (!isImdbCode({ movieId })) continue;
      if (!(await releaseEngine({ movieId }))) {
        logCleanup(`${movieId} kept (still downloading)`);
        continue;
      }
      await deleteMovieFiles({ movieId });
      await deleteMovieFromDb({ movieId });
      logCleanup(`${movieId} deleted (not watched for ${env.CLEANUP_AFTER_DAYS} days)`);
    }
  } catch (error) {
    logCleanup(`failed (${error instanceof Error ? error.message : String(error)})`);
  }
}

function logCleanup(message: string): void {
  console.log(`[cleanup] ${message}`);
}
