import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '../../config/env';
import { loadBencode } from './bencode';
import { getDcodedTorrentFileFromBencode, logTorrent } from './utils';
import type { DecodedTorrentFile } from './utils';

const FETCH_TIMEOUT_MS: number = 10_000; // a slow website must not block a viewer forever
const MAX_TORRENT_BYTES: number = 5 * 1024 * 1024; // a .torrent is a few KB: more = not a .torrent (or an attack)
const INFO_HASH_PATTERN: RegExp = /^[0-9a-f]{40}$/; // 20 bytes in hex

// movie's { torrentUrl, hash } → its checked .torrent.
// cache first (<DOWNLOADS_PATH>/<hash>.torrent), else download it. Never returns a torrent with another hash
export async function getTorrentFile({
  torrentUrl,
  hash,
}: {
  torrentUrl: string;
  hash: string;
}): Promise<DecodedTorrentFile> {
  const expectedHash: string = hash.toLowerCase(); // the API gives it in uppercase, our hex is lowercase
  if (!INFO_HASH_PATTERN.test(expectedHash)) throw new Error(`invalid info hash: ${hash}`);
  // next to the movie folder, not inside it: a torrent could contain its own file with the same name
  const cachePath: string = join(env.DOWNLOADS_PATH, `${expectedHash}.torrent`);

  const cachedBytes: Buffer | null = await readFile(cachePath).catch(() => null);
  if (cachedBytes) {
    const cachedTorrent: DecodedTorrentFile | null = await decodeTorrentFile({
      bytes: cachedBytes,
    }).catch(() => null);
    if (cachedTorrent?.infoHashHex === expectedHash) {
      logTorrent(`.torrent from cache: ${expectedHash} (hash ✔)`);
      return cachedTorrent;
    }
    logTorrent(`.torrent in cache is broken: downloading it again`);
  }

  const bytes: Buffer = await fetchTorrentFile({ url: torrentUrl });
  const torrentFile: DecodedTorrentFile = await decodeTorrentFile({ bytes });
  if (torrentFile.infoHashHex !== expectedHash)
    throw new Error(`hash mismatch: expected ${expectedHash}, got ${torrentFile.infoHashHex}`);

  await mkdir(env.DOWNLOADS_PATH, { recursive: true });
  await writeFile(cachePath, bytes); // only a checked torrent goes to the cache
  logTorrent(`.torrent downloaded (${bytes.length} bytes), hash ${expectedHash} ✔, saved to cache`);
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
