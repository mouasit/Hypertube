import { logEveryPieces, maxPeers, ourPeerId } from '../../constants';
import { connectToPeer, downloadPiece } from './peer';
import { createVideoFile, openVideoFile, writePiece } from './storage';
import { getPeers } from './tracker';
import type { PeerConnection } from './peer';
import type { FileInfo, TorrentFile } from './torrentFile';
import type { Peer } from './tracker';
import type { FileHandle } from 'node:fs/promises';

export type Engine = {
  videoFile: FileInfo;
  startDownload: () => Promise<void>;
  waitForRange: ({ start, end }: { start: number; end: number }) => Promise<void>;
  readVideo: ({ start, end }: { start: number; end: number }) => Promise<Buffer>;
  isComplete: () => boolean;
  close: () => Promise<void>;
};

type Waiter = {
  pieces: number[];
  resolve: () => void;
  reject: (error: Error) => void;
};

export async function createEngine({
  movieId,
  torrentFile,
  isAlreadyComplete,
}: {
  movieId: string;
  torrentFile: TorrentFile;
  isAlreadyComplete: boolean;
}): Promise<Engine> {
  const { videoFile } = torrentFile;
  const videoHandle: FileHandle = isAlreadyComplete
    ? await openVideoFile({ movieId, torrentFile })
    : await createVideoFile({ movieId, torrentFile });

  const firstPiece: number = getPieceIndex({ position: 0 });
  const lastPiece: number = getPieceIndex({ position: videoFile.length - 1 });
  const videoPieces: number = lastPiece - firstPiece + 1;

  const donePieces: Set<number> = new Set();
  if (isAlreadyComplete)
    for (let pieceIndex = firstPiece; pieceIndex <= lastPiece; pieceIndex++)
      donePieces.add(pieceIndex);
  const piecesInProgress: Set<number> = new Set();
  const waiters: Waiter[] = [];
  let playhead: number = firstPiece;
  let downloadError: Error | null = null;

  return { videoFile, startDownload, waitForRange, readVideo, isComplete, close };

  async function startDownload(): Promise<void> {
    if (isComplete()) return;
    try {
      const peers: Peer[] = await getPeers({ torrentFile, myPeerId: ourPeerId });
      const workers: Promise<void>[] = [];
      for (let index = 0; index < maxPeers; index++) workers.push(runWorker({ peers }));
      await Promise.all(workers);

      if (!isComplete())
        throw new Error(`no more peers (${donePieces.size} / ${videoPieces} pieces)`);
      console.log(`[torrent] ${movieId}: download complete`);
    } catch (error) {
      downloadError = error instanceof Error ? error : new Error(String(error));
      for (const waiter of waiters) waiter.reject(downloadError);
      waiters.length = 0;
      throw downloadError;
    }
  }

  async function runWorker({ peers }: { peers: Peer[] }): Promise<void> {
    while (!isComplete()) {
      const peer: Peer | undefined = peers.shift();
      if (!peer) return;
      const connection: PeerConnection | null = await connectToPeer({
        peer,
        torrentFile,
        myPeerId: ourPeerId,
      });
      if (!connection) continue;
      await downloadFromPeer({ connection });
      connection.socket.destroy();
    }
  }

  async function downloadFromPeer({ connection }: { connection: PeerConnection }): Promise<void> {
    while (true) {
      const pieceIndex: number | undefined = pickPiece({ connection });
      if (pieceIndex === undefined) return;
      piecesInProgress.add(pieceIndex);
      try {
        const piece: Buffer = await downloadPiece({ connection, torrentFile, pieceIndex });
        await writePiece({ torrentFile, videoHandle, pieceIndex, piece });
        donePieces.add(pieceIndex);
        wakeUpWaiters();
        if (donePieces.size % logEveryPieces === 0)
          console.log(`[torrent] ${movieId}: ${donePieces.size} / ${videoPieces} pieces`);
      } catch (error) {
        const reason: string = error instanceof Error ? error.message : String(error);
        console.log(
          `[torrent] ${movieId}: piece ${pieceIndex} failed with ${connection.address} (${reason})`,
        );
        return;
      } finally {
        piecesInProgress.delete(pieceIndex);
      }
    }
  }

  function pickPiece({ connection }: { connection: PeerConnection }): number | undefined {
    function isFree(pieceIndex: number): boolean {
      return (
        connection.pieces.has(pieceIndex) &&
        !donePieces.has(pieceIndex) &&
        !piecesInProgress.has(pieceIndex)
      );
    }

    for (const waiter of waiters)
      for (const pieceIndex of waiter.pieces) if (isFree(pieceIndex)) return pieceIndex;
    for (let offset = 0; offset < videoPieces; offset++) {
      const pieceIndex: number = firstPiece + ((playhead - firstPiece + offset) % videoPieces);
      if (isFree(pieceIndex)) return pieceIndex;
    }
    return undefined;
  }

  function waitForRange({ start, end }: { start: number; end: number }): Promise<void> {
    const missingPieces: number[] = [];
    for (
      let pieceIndex = getPieceIndex({ position: start });
      pieceIndex <= getPieceIndex({ position: end });
      pieceIndex++
    )
      if (!donePieces.has(pieceIndex)) missingPieces.push(pieceIndex);

    if (missingPieces.length === 0) return Promise.resolve();
    if (downloadError) return Promise.reject(downloadError);
    playhead = missingPieces[0];
    return new Promise((resolve, reject) =>
      waiters.push({ pieces: missingPieces, resolve, reject }),
    );
  }

  function wakeUpWaiters(): void {
    for (const waiter of [...waiters]) {
      if (!waiter.pieces.every((pieceIndex) => donePieces.has(pieceIndex))) continue;
      waiters.splice(waiters.indexOf(waiter), 1);
      waiter.resolve();
    }
  }

  function getPieceIndex({ position }: { position: number }): number {
    return Math.floor((videoFile.start + position) / torrentFile.pieceLength);
  }

  async function readVideo({ start, end }: { start: number; end: number }): Promise<Buffer> {
    const buffer: Buffer = Buffer.alloc(end - start + 1);
    const { bytesRead } = await videoHandle.read(buffer, 0, buffer.length, start);
    return buffer.subarray(0, bytesRead);
  }

  function isComplete(): boolean {
    return donePieces.size === videoPieces;
  }

  async function close(): Promise<void> {
    await videoHandle.close();
  }
}
