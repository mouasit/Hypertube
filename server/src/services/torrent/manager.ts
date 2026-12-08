import { createEngine } from './engine';
import { getMovieFromDb, saveMovieStatusInDb } from './movieDb';
import { isVideoOnDisk } from './storage';
import { getTorrentFile } from './torrentFile';
import type { MovieDb } from '../../models/Movie.model';
import type { Engine } from './engine';
import type { TorrentFile } from './torrentFile';

const engines: Map<string, Promise<Engine | null>> = new Map();

export function getOrCreateEngine({ movieId }: { movieId: string }): Promise<Engine | null> {
  const existingEngine: Promise<Engine | null> | undefined = engines.get(movieId);
  if (existingEngine) return existingEngine;

  const enginePromise: Promise<Engine | null> = startEngine({ movieId });
  engines.set(movieId, enginePromise);
  enginePromise
    .then((engine) => {
      if (!engine) engines.delete(movieId);
    })
    .catch(() => engines.delete(movieId));
  return enginePromise;
}

export async function releaseEngine({ movieId }: { movieId: string }): Promise<boolean> {
  const engine: Engine | null | undefined = await engines.get(movieId)?.catch(() => null);
  if (!engine) return true;
  if (!engine.isComplete()) return false;
  await forgetEngine({ movieId, engine });
  return true;
}

async function startEngine({ movieId }: { movieId: string }): Promise<Engine | null> {
  const torrentFile: TorrentFile | null = await getTorrentFile({ movieId });
  if (!torrentFile) return null;

  const movieDb: MovieDb | null = await getMovieFromDb({ movieId });
  const isComplete: boolean =
    movieDb?.status === 'complete' && (await isVideoOnDisk({ movieId, torrentFile }));
  if (!isComplete) await saveMovieStatusInDb({ movieId, status: 'downloading' });

  const engine: Engine = await createEngine({
    movieId,
    torrentFile,
    isAlreadyComplete: isComplete,
  });
  console.log(`[torrent] ${movieId}: ${isComplete ? 'on disk' : 'download started'}`);
  downloadInBackground({ movieId, engine });
  return engine;
}

async function downloadInBackground({
  movieId,
  engine,
}: {
  movieId: string;
  engine: Engine;
}): Promise<void> {
  try {
    await engine.startDownload();
  } catch (error) {
    console.log(
      `[torrent] ${movieId}: download stopped (${error instanceof Error ? error.message : error})`,
    );
    await forgetEngine({ movieId, engine });
    return;
  }
  await saveMovieStatusInDb({ movieId, status: 'complete' });
}

async function forgetEngine({
  movieId,
  engine,
}: {
  movieId: string;
  engine: Engine;
}): Promise<void> {
  const currentEngine: Engine | null | undefined = await engines.get(movieId)?.catch(() => null);
  if (currentEngine === engine) engines.delete(movieId);
  await engine.close().catch(() => {});
}
