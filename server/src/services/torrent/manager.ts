import { createEngine } from './engine';
import { getMovieRecord, saveMovieStatus } from './movieRecord';
import { isImdbCode } from './movieTorrent';
import { areFilesOnDisk } from './storage';
import { getTorrentFile } from './torrentFile';
import { createMyPeerId, logTorrent } from './utils';
import type { MovieRecord } from '../../models/Movie.model';
import type { DownloadEngine } from './engine';
import type { DecodedTorrentFile } from './utils';

// our peer id: the same for every engine of this server
const MY_PEER_ID: string = createMyPeerId();

// movie id → the PROMISE of its engine (not the engine): stored before any await,
// so 2 requests arriving at the same time share 1 engine instead of creating 2
const engines: Map<string, Promise<DownloadEngine | null>> = new Map();

// returns the movie's engine, and creates it (+ starts its download in the background) the first time.
// null = the movie doesn't exist. rejects = something is broken (API / website down, bad torrent...)
export function getOrCreateEngine({
  movieId,
}: {
  movieId: string;
}): Promise<DownloadEngine | null> {
  const existingEngine: Promise<DownloadEngine | null> | undefined = engines.get(movieId);
  if (existingEngine) return existingEngine;

  const enginePromise: Promise<DownloadEngine | null> = startEngine({ movieId });
  engines.set(movieId, enginePromise); // right away, before anything is awaited
  enginePromise.then(
    (engine: DownloadEngine | null) => {
      if (engine) return;
      engines.delete(movieId); // unknown movie: don't keep it
      logTorrent(`${movieId}: movie not found`);
    },
    (error: Error) => {
      engines.delete(movieId); // failed: the next request tries again
      logTorrent(`${movieId}: no engine (${error.message})`);
    },
  );
  return enginePromise;
}

// the cleanup is going to delete this movie's files: forget its engine and close its video file,
// so the next viewer starts a fresh one. false = still downloading: keep it, don't delete
export async function releaseEngine({ movieId }: { movieId: string }): Promise<boolean> {
  const enginePromise: Promise<DownloadEngine | null> | undefined = engines.get(movieId);
  if (!enginePromise) return true; // no engine in memory: nothing to release

  const engine: DownloadEngine | null = await enginePromise.catch(() => null);
  if (engine && !engine.isComplete()) return false;
  engines.delete(movieId);
  await engine?.close();
  return true;
}

// movie id → .torrent (cache, else movie API) → engine. The DB only says if the movie is complete.
// null = the movie doesn't exist
async function startEngine({ movieId }: { movieId: string }): Promise<DownloadEngine | null> {
  if (!isImdbCode({ movieId })) return null; // also keeps the folder name safe: only tt + digits
  const torrentFile: DecodedTorrentFile | null = await getTorrentFile({ movieId });
  if (!torrentFile) return null;

  const record: MovieRecord | null = await getMovieRecord({ movieId });
  logTorrent(`${movieId}: ${record ? `record found (${record.status})` : 'no record'}`);

  // the DB is the register, the disk is the truth: "complete" only if the files are really there
  const isComplete: boolean =
    record?.status === 'complete' && (await areFilesOnDisk({ movieId, torrentFile }));
  if (record?.status === 'complete' && !isComplete)
    logTorrent(`${movieId}: record says complete, but the files are missing → download again`);

  await saveMovieStatus({ movieId, status: isComplete ? 'complete' : 'downloading' });

  logTorrent(
    `engine created: ${movieId} (${torrentFile.infoHashHex})${isComplete ? ', complete: read from disk only' : ''}`,
  );
  const engine: DownloadEngine = await createEngine({
    torrentFile,
    movieId,
    myPeerId: MY_PEER_ID,
    isAlreadyComplete: isComplete,
  });

  // no await: the download runs in the background while viewers already watch what is on disk
  engine
    .startDownload()
    .then(() => {
      if (!isComplete) return saveMovieStatus({ movieId, status: 'complete' });
    })
    .catch((error: Error) => {
      logTorrent(`download stopped: ${movieId} (${error.message})`);
      return forgetFailedEngine({ movieId, engine });
    });
  return engine;
}

// a dead engine must not stay in the Map: every next viewer would get it and fail forever.
// Forgotten = the next viewer starts a fresh engine (new trackers, new peers)
async function forgetFailedEngine({
  movieId,
  engine,
}: {
  movieId: string;
  engine: DownloadEngine;
}): Promise<void> {
  const currentEngine: DownloadEngine | null | undefined = await engines
    .get(movieId)
    ?.catch(() => null);
  if (currentEngine === engine) engines.delete(movieId); // only this one: never a newer engine
  await engine.close().catch(() => {});
  logTorrent(`${movieId}: engine forgotten, the next viewer tries again`);
}
