import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '../../config/env';
import { loadBencode } from './bencode';
import { getMovieTorrent } from './movieTorrent';
import { getDcodedTorrentFileFromBencode, logTorrent } from './utils';
import type { MovieTorrent } from './movieTorrent';
import type { DecodedTorrentFile } from './utils';

const FETCH_TIMEOUT_MS: number = 10_000; // a slow website must not block a viewer forever
const MAX_TORRENT_BYTES: number = 5 * 1024 * 1024; // a .torrent is a few KB: more = not a .torrent (or an attack)
const INFO_HASH_PATTERN: RegExp = /^[0-9a-f]{40}$/; // 20 bytes in hex

// movie id → its .torrent. null = the movie doesn't exist.
// 1) cache (<DOWNLOADS_PATH>/<movie id>.torrent): trusted, its hash was checked when it was saved
// 2) else: movie API → { torrentUrl, hash } → download → hash check → save to the cache
export async function getTorrentFile({
  movieId,
}: {
  movieId: string;
}): Promise<DecodedTorrentFile | null> {
  // next to the movie folder, not inside it: a torrent could contain its own file with the same name
  const cachePath: string = join(env.DOWNLOADS_PATH, `${movieId}.torrent`);

  const cachedBytes: Buffer | null = await readFile(cachePath).catch(() => null);
  if (cachedBytes) {
    const cachedTorrent: DecodedTorrentFile | null = await decodeTorrentFile({
      bytes: cachedBytes,
    }).catch(() => null);
    if (cachedTorrent) {
      logTorrent(`${movieId}: .torrent from cache (${cachedTorrent.infoHashHex})`);
      return cachedTorrent;
    }
    logTorrent(`${movieId}: .torrent in cache is broken: downloading it again`);
  }

  const movieTorrent: MovieTorrent | null = await getMovieTorrent({ movieId });
  if (!movieTorrent) return null;
  const expectedHash: string = movieTorrent.hash.toLowerCase(); // the API gives it in uppercase, our hex is lowercase
  if (!INFO_HASH_PATTERN.test(expectedHash))
    throw new Error(`invalid info hash: ${movieTorrent.hash}`);

  const bytes: Buffer = await fetchTorrentFile({ url: movieTorrent.torrentUrl });
  const torrentFile: DecodedTorrentFile = await decodeTorrentFile({ bytes });
  if (torrentFile.infoHashHex !== expectedHash)
    throw new Error(`hash mismatch: expected ${expectedHash}, got ${torrentFile.infoHashHex}`);

  await mkdir(env.DOWNLOADS_PATH, { recursive: true });
  await writeFile(cachePath, bytes); // only a checked torrent goes to the cache
  logTorrent(
    `${movieId}: .torrent downloaded (${bytes.length} bytes), hash ${expectedHash} ✔, saved to cache`,
  );
  return torrentFile;
}

// downloads the .torrent bytes: http(s) only, 10 s max, 5 MB max
async function fetchTorrentFile({ url }: { url: string }): Promise<Buffer> {
  if (!URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol))
    throw new Error(`invalid .torrent url: ${url}`);
  logTorrent(`downloading .torrent: ${url}`);

  // the timeout covers the whole download (headers + body), not just the connection
  const response: Response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`.torrent download failed: HTTP ${response.status}`);
  if (Number(response.headers.get('content-length')) > MAX_TORRENT_BYTES)
    throw new Error('.torrent too big');
  if (!response.body) throw new Error('.torrent download failed: empty answer');

  // read it chunk by chunk and stop past the limit (content-length can be missing or lie).
  // bytes, never response.text(): text would change some bytes, and the hash would not match anymore
  const chunks: Uint8Array[] = [];
  let totalBytes: number = 0;
  for await (const chunk of response.body) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_TORRENT_BYTES) throw new Error('.torrent too big');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// bytes → checked torrent (throws if it's not a torrent: an HTML error page, garbage...)
async function decodeTorrentFile({ bytes }: { bytes: Buffer }): Promise<DecodedTorrentFile> {
  const bencode = await loadBencode();
  let fileBencode: unknown;
  try {
    fileBencode = bencode.decode(bytes);
  } catch {
    throw new Error('not a .torrent file (bencode decode failed)');
  }
  return getDcodedTorrentFileFromBencode({ fileBencode, bencode });
}
