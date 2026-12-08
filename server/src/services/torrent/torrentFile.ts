import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { env } from '../../config/env';
import {
  fetchTimeoutMs,
  imdbCodePattern,
  movieDetailsApiUrl,
  videoExtensions,
} from '../../constants';
import {
  BencodedTorrentSchema,
  MovieDetailsSchema,
  TorrentInfoSchema,
} from '../../schemas/Torrent.schema';
import { loadBencode } from './bencode';

export type FileInfo = {
  path: string;
  length: number;
  start: number;
};

export type TorrentFile = {
  infoHash: Buffer;
  trackerUrls: string[];
  pieceLength: number;
  pieceHashes: Buffer;
  totalPieces: number;
  totalLength: number;
  files: FileInfo[];
  videoFile: FileInfo;
};

export function isImdbCode({ movieId }: { movieId: string }): boolean {
  return imdbCodePattern.test(movieId);
}

export async function getTorrentFile({
  movieId,
}: {
  movieId: string;
}): Promise<TorrentFile | null> {
  if (!isImdbCode({ movieId })) return null;
  const movieFolder: string = join(env.DOWNLOADS_PATH, movieId);
  const cachePath: string = join(movieFolder, 'movie.torrent');

  const cachedBytes: Buffer | null = await readFile(cachePath).catch(() => null);
  if (cachedBytes) return decodeTorrentFile({ bytes: cachedBytes });

  const torrentUrl: string | null = await getTorrentUrl({ movieId });
  if (!torrentUrl) return null;
  const response: Response = await fetch(torrentUrl, {
    signal: AbortSignal.timeout(fetchTimeoutMs),
  });
  if (!response.ok) throw new Error(`.torrent download failed: HTTP ${response.status}`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());

  const torrentFile: TorrentFile = await decodeTorrentFile({ bytes });
  await mkdir(movieFolder, { recursive: true });
  await writeFile(cachePath, bytes);
  return torrentFile;
}

export function getPieceSize({
  torrentFile,
  pieceIndex,
}: {
  torrentFile: TorrentFile;
  pieceIndex: number;
}): number {
  if (pieceIndex < torrentFile.totalPieces - 1) return torrentFile.pieceLength;
  return torrentFile.totalLength - torrentFile.pieceLength * (torrentFile.totalPieces - 1);
}

async function getTorrentUrl({ movieId }: { movieId: string }): Promise<string | null> {
  const response: Response = await fetch(`${movieDetailsApiUrl}?imdb_id=${movieId}`, {
    signal: AbortSignal.timeout(fetchTimeoutMs),
  });
  if (!response.ok) throw new Error(`movie API: HTTP ${response.status}`);

  const body: string = await response.text();
  if (body.trim() === '') return null;
  const parsedDetails = MovieDetailsSchema.safeParse(JSON.parse(body));
  if (!parsedDetails.success) throw new Error('movie API: unexpected answer');

  const { movie } = parsedDetails.data.data;
  if (movie.imdb_code !== movieId) return null;
  return movie.torrents?.[0]?.url ?? null;
}

async function decodeTorrentFile({ bytes }: { bytes: Buffer }): Promise<TorrentFile> {
  const bencode = await loadBencode();
  const decodedTorrent: unknown = bencode.decode(bytes);
  const parsedTorrent = BencodedTorrentSchema.safeParse(decodedTorrent);
  if (!parsedTorrent.success) throw new Error('not a valid .torrent');
  const { info } = parsedTorrent.data;
  const textDecoder = new TextDecoder();

  const { info: originalInfo } = TorrentInfoSchema.parse(decodedTorrent);
  const infoHash: Buffer = createHash('sha1').update(bencode.encode(originalInfo)).digest();

  const torrentFiles = info.files ?? [{ length: info.length ?? 0, path: [info.name] }];
  const files: FileInfo[] = [];
  let start: number = 0;
  for (const torrentFile of torrentFiles) {
    const pathParts: string[] = torrentFile.path.map((part) => textDecoder.decode(part));
    if (!pathParts.every(isSafePathPart))
      throw new Error(`unsafe file path in the .torrent: ${pathParts.join('/')}`);
    files.push({ path: pathParts.join('/'), length: torrentFile.length, start });
    start += torrentFile.length;
  }

  const totalLength: number = start;
  const totalPieces: number = info.pieces.length / 20;
  if (totalLength === 0 || totalPieces !== Math.ceil(totalLength / info['piece length']))
    throw new Error("broken .torrent: the pieces don't match the files");

  const videoFile: FileInfo = files.reduce((biggest, file) =>
    file.length > biggest.length ? file : biggest,
  );
  if (!videoExtensions.includes(extname(videoFile.path).toLowerCase()))
    throw new Error(`no video in the .torrent (biggest file: ${videoFile.path})`);

  const { announce, 'announce-list': announceList } = parsedTorrent.data;
  const trackerUrls: string[] = [announce, ...(announceList ?? []).flat()]
    .filter((trackerUrl) => trackerUrl !== undefined)
    .map((trackerUrl) => textDecoder.decode(trackerUrl));

  return {
    infoHash,
    trackerUrls: [...new Set(trackerUrls)],
    pieceLength: info['piece length'],
    pieceHashes: Buffer.from(info.pieces),
    totalPieces,
    totalLength,
    files,
    videoFile,
  };
}

function isSafePathPart(part: string): boolean {
  return part !== '' && part !== '.' && part !== '..' && !/[/\\\0]/.test(part);
}
