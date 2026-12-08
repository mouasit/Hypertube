import { mkdir, open, rm, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { env } from '../../config/env';
import type { TorrentFile } from './torrentFile';
import type { FileHandle } from 'node:fs/promises';

export async function createVideoFile({
  movieId,
  torrentFile,
}: {
  movieId: string;
  torrentFile: TorrentFile;
}): Promise<FileHandle> {
  const videoPath: string = join(env.DOWNLOADS_PATH, movieId, torrentFile.videoFile.path);
  await mkdir(dirname(videoPath), { recursive: true });
  return open(videoPath, 'w+');
}

export async function openVideoFile({
  movieId,
  torrentFile,
}: {
  movieId: string;
  torrentFile: TorrentFile;
}): Promise<FileHandle> {
  return open(join(env.DOWNLOADS_PATH, movieId, torrentFile.videoFile.path), 'r');
}

export async function writePiece({
  torrentFile,
  videoHandle,
  pieceIndex,
  piece,
}: {
  torrentFile: TorrentFile;
  videoHandle: FileHandle;
  pieceIndex: number;
  piece: Buffer;
}): Promise<void> {
  const { videoFile } = torrentFile;
  const pieceStart: number = pieceIndex * torrentFile.pieceLength;
  const start: number = Math.max(pieceStart, videoFile.start);
  const end: number = Math.min(pieceStart + piece.length, videoFile.start + videoFile.length);
  if (start >= end) return;

  await videoHandle.write(piece, start - pieceStart, end - start, start - videoFile.start);
}

export async function isVideoOnDisk({
  movieId,
  torrentFile,
}: {
  movieId: string;
  torrentFile: TorrentFile;
}): Promise<boolean> {
  const { videoFile } = torrentFile;
  const videoStat = await stat(join(env.DOWNLOADS_PATH, movieId, videoFile.path)).catch(() => null);
  return videoStat?.size === videoFile.length;
}

export async function deleteMovieFiles({ movieId }: { movieId: string }): Promise<void> {
  await rm(join(env.DOWNLOADS_PATH, movieId), { recursive: true, force: true });
}
