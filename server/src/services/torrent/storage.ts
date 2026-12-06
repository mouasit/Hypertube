import { createHash } from 'node:crypto';
import { mkdir, open, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { env } from '../../config/env';
import { SUBTITLE_LANGUAGES } from '../subtitles';
import { getFilesPositions, getPieceHash, getPieceParts, getPieceSize } from './utils';
import type { DecodedTorrentFile, FilePosition, PiecePart } from './utils';
import type { FileHandle } from 'node:fs/promises';

// creates <DOWNLOADS_PATH>/<movie id>/ and returns its path (1 torrent per movie: the folder is named by the movie)
export async function createDownloadFolder({ movieId }: { movieId: string }): Promise<string> {
  const folder: string = join(env.DOWNLOADS_PATH, movieId);
  await mkdir(folder, { recursive: true }); // also creates downloads/, no error if it already exists
  return folder;
}

// deletes everything of this movie: its folder (the video), its .torrent and its subtitles.
// force: no error if a file is already gone
export async function deleteMovieFiles({ movieId }: { movieId: string }): Promise<void> {
  const paths: string[] = [
    join(env.DOWNLOADS_PATH, movieId),
    join(env.DOWNLOADS_PATH, `${movieId}.torrent`),
    ...SUBTITLE_LANGUAGES.map((language) => join(env.DOWNLOADS_PATH, `${movieId}.${language}.vtt`)),
  ];
  for (const path of paths) await rm(path, { recursive: true, force: true });
}

// every file of the torrent is on disk with its exact size (a deleted folder or a cut file → false).
// only trusted for a movie the DB says is complete: a file being downloaded can already have its full size
export async function areFilesOnDisk({
  movieId,
  torrentFile,
}: {
  movieId: string;
  torrentFile: DecodedTorrentFile;
}): Promise<boolean> {
  const folder: string = join(env.DOWNLOADS_PATH, movieId);
  for (const file of getFilesPositions({ torrentFile })) {
    const fileStat = await stat(join(folder, file.path)).catch(() => null);
    if (!fileStat?.isFile() || fileStat.size !== file.length) return false;
  }
  return true;
}

// opens every file once and keeps its handle (key = file path, same as PiecePart.path)
export async function openFiles({
  folder,
  filesPositions,
}: {
  folder: string;
  filesPositions: FilePosition[];
}): Promise<Map<string, FileHandle>> {
  const fileHandles: Map<string, FileHandle> = new Map();

  for (const file of filesPositions) {
    const filePath: string = resolve(folder, file.path);
    // 2nd guard against path traversal (the 1st one is in checkTorrentFile): never write outside the folder
    if (!filePath.startsWith(folder + sep)) throw new Error(`unsafe file path: ${file.path}`);
    await mkdir(dirname(filePath), { recursive: true }); // if the path has sub-folders, like "subs/en.srt"
    // "r+" = read + write and KEEP what is already there (for resume). It fails if the file doesn't exist:
    // then "w+" = create it (read + write too)
    const fileHandle: FileHandle = await open(filePath, 'r+').catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT')
          // ENOENT = no such file: any other error is a real problem
          throw error;
        return open(filePath, 'w+');
      },
    );
    fileHandles.set(file.path, fileHandle);
  }
  return fileHandles;
}

// closes every open file (call it once, at the end)
export async function closeFiles({
  fileHandles,
}: {
  fileHandles: Map<string, FileHandle>;
}): Promise<void> {
  for (const fileHandle of fileHandles.values()) await fileHandle.close();
}

// writes a verified piece into the right file(s), at the right position
export async function writePiece({
  piece,
  pieceIndex,
  torrentFile,
  filesPositions,
  fileHandles,
}: {
  piece: Buffer;
  pieceIndex: number;
  torrentFile: DecodedTorrentFile;
  filesPositions: FilePosition[];
  fileHandles: Map<string, FileHandle>;
}): Promise<void> {
  const pieceParts: PiecePart[] = getPieceParts({ torrentFile, filesPositions, pieceIndex });

  for (const part of pieceParts) {
    const fileHandle: FileHandle | undefined = fileHandles.get(part.path);
    if (!fileHandle) throw new Error(`No open file for ${part.path}`);

    // take (pieceEnd - pieceStart) bytes from the piece, starting at pieceStart, and put them at filePosition in the file
    await fileHandle.write(
      piece,
      part.pieceStart,
      part.pieceEnd - part.pieceStart,
      part.filePosition,
    );
  }
}

// writePiece in reverse: reads a piece back from the file(s) on disk
export async function readPiece({
  pieceIndex,
  torrentFile,
  filesPositions,
  fileHandles,
}: {
  pieceIndex: number;
  torrentFile: DecodedTorrentFile;
  filesPositions: FilePosition[];
  fileHandles: Map<string, FileHandle>;
}): Promise<Buffer> {
  const piece: Buffer = Buffer.alloc(getPieceSize({ torrentFile, pieceIndex })); // empty box (zeros)
  const pieceParts: PiecePart[] = getPieceParts({ torrentFile, filesPositions, pieceIndex });

  for (const part of pieceParts) {
    const fileHandle: FileHandle | undefined = fileHandles.get(part.path);
    if (!fileHandle) throw new Error(`No open file for ${part.path}`);

    // take (pieceEnd - pieceStart) bytes from filePosition in the file, and put them at pieceStart in the box
    // (if the file is too short, the missing bytes just stay zeros)
    await fileHandle.read(
      piece,
      part.pieceStart,
      part.pieceEnd - part.pieceStart,
      part.filePosition,
    );
  }
  return piece;
}

// resume: checks every piece already on disk with SHA-1 and returns the ones that are correct
export async function getPiecesOnDisk({
  torrentFile,
  filesPositions,
  fileHandles,
}: {
  torrentFile: DecodedTorrentFile;
  filesPositions: FilePosition[];
  fileHandles: Map<string, FileHandle>;
}): Promise<Set<number>> {
  const totalPieces: number = torrentFile.info.pieces.length / 20;
  const piecesOnDisk: Set<number> = new Set();

  for (let pieceIndex = 0; pieceIndex < totalPieces; pieceIndex++) {
    const piece: Buffer = await readPiece({ pieceIndex, torrentFile, filesPositions, fileHandles });
    const hash: Buffer = createHash('sha1').update(piece).digest();

    if (hash.equals(getPieceHash({ torrentFile, pieceIndex })))
      // same as downloadPiece: a missing or broken piece can't match
      piecesOnDisk.add(pieceIndex);
  }
  return piecesOnDisk;
}
