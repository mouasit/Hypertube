import { createEngine } from './engine';
import { getMovieTorrent } from './movieTorrent';
import { getTorrentFile } from './torrentFile';
import { createMyPeerId, logTorrent } from './utils';
import type { DownloadEngine } from './engine';
import type { MovieTorrent } from './movieTorrent';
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

// movie id → { torrentUrl, hash } → checked .torrent → engine. null = the movie doesn't exist
async function startEngine({ movieId }: { movieId: string }): Promise<DownloadEngine | null> {
  const movieTorrent: MovieTorrent | null = await getMovieTorrent({ movieId });
  if (!movieTorrent) return null;
  const torrentFile: DecodedTorrentFile = await getTorrentFile(movieTorrent);

  logTorrent(`engine created: ${movieId} (${torrentFile.infoHashHex})`);
  const engine: DownloadEngine = await createEngine({ torrentFile, myPeerId: MY_PEER_ID });

  // no await: the download runs in the background while viewers already watch what is on disk
  engine
    .startDownload()
    .catch((error: Error) => logTorrent(`download stopped: ${movieId} (${error.message})`));
  return engine;
}
