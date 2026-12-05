import { readFile } from 'fs/promises';
import path from 'path';
import { loadBencode } from './bencode';
import { createEngine } from './engine';
import { createMyPeerId, getDcodedTorrentFileFromBencode, logTorrent } from './utils';
import type { DownloadEngine } from './engine';
import type { BencodedTorrentFile, DecodedTorrentFile } from './utils';

// test movies only (legal, public domain / CC): real movies from the movie list come on Day 12 (info hash / magnet)
const TORRENTS_DIR: string = path.resolve(__dirname, '../../../torrents');
const TEST_TORRENTS: Map<string, string> = new Map([
  ['big-buck-bunny', path.join(TORRENTS_DIR, 'big-buck-bunny.torrent')],
]);

// our peer id: the same for every engine of this server
const MY_PEER_ID: string = createMyPeerId();

// movie id → the PROMISE of its engine (not the engine): stored before any await,
// so 2 requests arriving at the same time share 1 engine instead of creating 2
const engines: Map<string, Promise<DownloadEngine>> = new Map();

export function isKnownMovie({ movieId }: { movieId: string }): boolean {
  return TEST_TORRENTS.has(movieId);
}

// returns the movie's engine, and creates it (+ starts its download in the background) the first time
export function getOrCreateEngine({ movieId }: { movieId: string }): Promise<DownloadEngine> {
  const existingEngine: Promise<DownloadEngine> | undefined = engines.get(movieId);
  if (existingEngine) return existingEngine;

  const enginePromise: Promise<DownloadEngine> = startEngine({ movieId });
  engines.set(movieId, enginePromise); // right away, before anything is awaited
  enginePromise.catch(() => engines.delete(movieId)); // creation failed (no tracker answered...): the next request tries again
  return enginePromise;
}

async function startEngine({ movieId }: { movieId: string }): Promise<DownloadEngine> {
  const torrentPath: string | undefined = TEST_TORRENTS.get(movieId);
  if (!torrentPath) throw new Error(`unknown movie: ${movieId}`);
  const bencode = await loadBencode();
  const fileBencode: BencodedTorrentFile = bencode.decode(await readFile(torrentPath));
  const torrentFile: DecodedTorrentFile = getDcodedTorrentFileFromBencode({ fileBencode, bencode });

  logTorrent(`engine created: ${movieId} (${torrentFile.infoHashHex})`);
  const engine: DownloadEngine = await createEngine({ torrentFile, myPeerId: MY_PEER_ID });

  // no await: the download runs in the background while viewers already watch what is on disk
  engine
    .startDownload()
    .catch((error: Error) => logTorrent(`download stopped: ${movieId} (${error.message})`));
  return engine;
}
