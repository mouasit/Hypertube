import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { downloadPiece, getPeersFromTrackers, getUnchokedPeer } from './connection';
import {
  closeFiles,
  createDownloadFolder,
  getPiecesOnDisk,
  openFiles,
  writePiece,
} from './storage';
import {
  createHandshake,
  getFilesPositions,
  getPieceIndexFromFilePosition,
  getSubtitleFile,
  getVideoEdgePieces,
  getVideoFile,
  logTorrent,
  pickPiece,
} from './utils';
import type { DownloadedPiece, PeerConnection } from './connection';
import type { DecodedTorrentFile, FilePosition, Peer, PiecePriority } from './utils';
import type { FileHandle } from 'node:fs/promises';

export type RangeWaiter = {
  pieces: number[]; // the pieces this waiter still needs
  resolve: () => void; // call it when they are all on disk
  reject: (error: Error) => void; // call it if the download crashed: these pieces will never come
};

// what the outside (index.ts today, the HTTP server on Day 10) can use
export type DownloadEngine = {
  videoFile: FilePosition;
  startDownload: () => Promise<void>; // resolves when every piece is on disk
  setPlayhead: ({ filePosition }: { filePosition: number }) => void; // the viewer jumped to this byte of the video
  waitForRange: ({
    start,
    end,
    signal,
  }: {
    start: number;
    end: number;
    signal?: AbortSignal;
  }) => Promise<void>; // resolves when bytes start → end (included) are on disk. signal aborted = the viewer left: stop waiting
  isComplete: () => boolean;
  readVideo: ({ start, end }: { start: number; end: number }) => Promise<Buffer>; // reads bytes start → end (included) of the video from disk
  readSubtitles: () => Promise<string | null>; // the .srt text (waits until it is downloaded), null = the torrent has no .srt
};

const MAX_REQUESTS_IN_FLIGHT: number = 5;
const MAX_PEERS: number = 5; // how many workers (peers) download at the same time
const URGENT_WINDOW: number = 20; // the next 20 pieces after the playhead (≈ 5 MB) are urgent
const URGENT_STUCK_MS: number = 5000; // an urgent piece slower than this gets a 2nd worker
const PROGRESS_EVERY: number = 10; // print the progress every 10 pieces

// prepares one download: files, resume, peers. Nothing is downloaded before startDownload()
// isAlreadyComplete: the DB says the movie is complete AND its files are on disk → trust them:
// no SHA-1 check of every piece, no trackers. The engine only reads from disk
export async function createEngine({
  movieId,
  torrentFile,
  myPeerId,
  isAlreadyComplete = false,
}: {
  movieId: string;
  torrentFile: DecodedTorrentFile;
  myPeerId: string;
  isAlreadyComplete?: boolean;
}): Promise<DownloadEngine> {
  const totalPieces: number = torrentFile.info.pieces.length / 20;
  const handshake: Buffer = createHandshake({ infoHash: torrentFile.infoHash, myPeerId });
  const filesPositions: FilePosition[] = getFilesPositions({ torrentFile });
  const videoFile: FilePosition = getVideoFile({ filesPositions });
  const subtitleFile: FilePosition | undefined = getSubtitleFile({ filesPositions });
  const edgePieces: number[] = getVideoEdgePieces({ torrentFile, videoFile });

  const folder: string = await createDownloadFolder({ movieId });
  const fileHandles: Map<string, FileHandle> = await openFiles({ folder, filesPositions });
  // claimed by a worker (or on disk from a previous run)
  const donePieces: Set<number> = isAlreadyComplete
    ? new Set(Array.from({ length: totalPieces }, (_, pieceIndex: number) => pieceIndex))
    : await getPiecesOnDisk({ torrentFile, filesPositions, fileHandles });
  const writtenPieces: Set<number> = new Set(donePieces); // really written on disk: waitForRange only trusts this one
  logTorrent(`resume: ${donePieces.size} / ${totalPieces} pieces already on disk`);
  logTorrent(`video file: ${videoFile.path} (${videoFile.length} bytes)`);
  logTorrent(`first + last pieces of the video: ${edgePieces.join(', ')}`);

  // the server's OWN way to read the video: read-only ("r"), never closed by startDownload,
  // so reading still works after the download is finished and the write files are closed
  const videoReadHandle: FileHandle = await open(join(folder, videoFile.path), 'r');

  // all trackers, merged, no duplicates. Everything on disk already: no need for peers
  const peersList: Peer[] =
    donePieces.size === totalPieces ? [] : await getPeersFromTrackers({ torrentFile, myPeerId });

  // piece → the workers downloading it right now (more than 1 only in endgame). Not in donePieces nor here = waiting
  // each worker is an AbortController: calling abort() tells that worker "stop, someone else got this piece"
  const piecesInProgress: Map<number, Set<AbortController>> = new Map();
  const pieceStartTimes: Map<number, number> = new Map(); // piece in progress → when its first worker started (urgent endgame)
  const triedPeers: Set<string> = new Set(); // "ip:port" of every peer already tried
  const waiters: RangeWaiter[] = []; // the waitForRange calls still waiting for pieces

  const activeWorkers: Set<Promise<void>> = new Set(); // the jobs running right now (looking for a peer OR downloading)
  let downloadingWorkers: number = 0; // only the workers downloading right now
  let noMorePeers: boolean = false;
  let downloadError: Error | null = null; // set if the download crashed: new waitForRange calls fail right away
  let playhead: number = 0; // the piece where the viewer is watching: pickPiece starts here

  let startTime: number = Date.now();
  let downloadedBytes: number = 0;

  return {
    videoFile,
    startDownload,
    setPlayhead,
    waitForRange,
    isComplete,
    readVideo,
    readSubtitles,
  };

  async function startDownload(): Promise<void> {
    startTime = Date.now();
    try {
      while (donePieces.size < totalPieces) {
        // fill the pool, but only while there is a free piece (otherwise new peers are wasted at the end)
        while (
          activeWorkers.size < MAX_PEERS &&
          !noMorePeers &&
          totalPieces - donePieces.size - piecesInProgress.size > 0
        )
          launchWorker();

        if (activeWorkers.size === 0)
          throw new Error(`No more peers to try: ${donePieces.size} / ${totalPieces} pieces done`);

        await Promise.race(activeWorkers); // wait until ONE job ends, then loop to refill the pool
      }
      await Promise.all(activeWorkers); // let the last workers see there is nothing left and close their socket
      logTorrent(`all ${totalPieces} pieces downloaded`);
    } catch (error) {
      // the download crashed: tell everyone waiting "sorry, it failed", instead of letting them wait forever
      downloadError = error instanceof Error ? error : new Error(String(error));
      rejectWaiters();
      throw downloadError;
    } finally {
      await closeFiles({ fileHandles }); // always runs: on success and on error
      logTorrent(`files closed in ${folder}`);
    }
  }

  // seek: the next pickPiece starts from this byte of the video. Pieces in progress just finish (no cancel)
  function setPlayhead({ filePosition }: { filePosition: number }): void {
    setPlayheadPiece({
      pieceIndex: getPieceIndexFromFilePosition({ torrentFile, videoFile, filePosition }),
    });
  }

  function setPlayheadPiece({ pieceIndex }: { pieceIndex: number }): void {
    if (pieceIndex === playhead) return;
    playhead = pieceIndex;
    logTorrent(`playhead: piece ${playhead}`);
  }

  // resolves when bytes start → end (included, like an HTTP Range) of the video are on disk
  function waitForRange({
    start,
    end,
    signal,
  }: {
    start: number;
    end: number;
    signal?: AbortSignal;
  }): Promise<void> {
    const firstPiece: number = getPieceIndexFromFilePosition({
      torrentFile,
      videoFile,
      filePosition: start,
    });
    const lastPiece: number = getPieceIndexFromFilePosition({
      torrentFile,
      videoFile,
      filePosition: end,
    });
    return waitForPieces({ firstPiece, lastPiece, isSeek: true, signal });
  }

  // resolves when every piece from firstPiece to lastPiece is on disk.
  // isSeek: true = the viewer wants this part now, so move the playhead there if it is far (the video).
  //         false = just wait, don't disturb the download order (the subtitles)
  // signal: the viewer's "stop button". Pressed (the browser left) = remove this waiter, so the workers don't download for nobody
  function waitForPieces({
    firstPiece,
    lastPiece,
    isSeek,
    signal,
  }: {
    firstPiece: number;
    lastPiece: number;
    isSeek: boolean;
    signal?: AbortSignal;
  }): Promise<void> {
    const missingPieces: number[] = [];
    for (let pieceIndex = firstPiece; pieceIndex <= lastPiece; pieceIndex++)
      if (!writtenPieces.has(pieceIndex)) missingPieces.push(pieceIndex);

    if (missingPieces.length === 0) return Promise.resolve(); // already on disk: no wait (works even if the download crashed)
    if (downloadError) return Promise.reject(downloadError); // missing AND the download is dead: they will never come
    if (signal?.aborted) return Promise.reject(new Error('viewer left')); // the viewer already left: don't even add a waiter

    // a request is also a seek: if the missing part is far from the playhead, move the playhead there
    const firstMissing: number = missingPieces[0];
    if (isSeek && (firstMissing < playhead || firstMissing >= playhead + URGENT_WINDOW))
      setPlayheadPiece({ pieceIndex: firstMissing });

    return new Promise((resolve, reject) => {
      // the viewer left: erase this waiter from the list (its pieces are not "wanted" anymore) and stop waiting
      const handleAbortRemoveWaiter = (): void => {
        const index: number = waiters.indexOf(waiter);
        if (index !== -1) waiters.splice(index, 1);
        reject(new Error('viewer left'));
      };
      // resolve / reject also stop listening to the stop button (cleanup)
      const waiter: RangeWaiter = {
        pieces: missingPieces,
        resolve: () => {
          signal?.removeEventListener('abort', handleAbortRemoveWaiter);
          resolve();
        },
        reject: (error: Error) => {
          signal?.removeEventListener('abort', handleAbortRemoveWaiter);
          reject(error);
        },
      };
      waiters.push(waiter);
      signal?.addEventListener('abort', handleAbortRemoveWaiter, { once: true });
    });
  }

  // reads the whole .srt file. Waits for its pieces first (for this torrent: piece 0, downloaded first anyway)
  async function readSubtitles(): Promise<string | null> {
    if (!subtitleFile || subtitleFile.length === 0) return null;
    const pieceLength: number = torrentFile.info['piece length'];
    const firstPiece: number = Math.floor(subtitleFile.start / pieceLength);
    const lastPiece: number = Math.floor((subtitleFile.end - 1) / pieceLength); // end is not included: -1 = its last byte
    await waitForPieces({ firstPiece, lastPiece, isSeek: false });

    const subtitleReadHandle: FileHandle = await open(join(folder, subtitleFile.path), 'r');
    try {
      const bytes: Buffer = Buffer.alloc(subtitleFile.length);
      await subtitleReadHandle.read(bytes, 0, subtitleFile.length, 0);
      return bytes.toString('utf8');
    } finally {
      await subtitleReadHandle.close(); // small file read once: close it right away
    }
  }

  // reads bytes start → end (included) of the video. Call it only after waitForRange, so the bytes are really there
  async function readVideo({ start, end }: { start: number; end: number }): Promise<Buffer> {
    const buffer: Buffer = Buffer.alloc(end - start + 1);
    const { bytesRead } = await videoReadHandle.read(buffer, 0, buffer.length, start);
    return buffer.subarray(0, bytesRead);
  }

  function isComplete(): boolean {
    return writtenPieces.size === totalPieces;
  }

  // every piece someone is waiting for, oldest request first (so nobody waits forever), without duplicates
  function getWantedPieces(): number[] {
    const wantedPieces: Set<number> = new Set(); // Set: keeps the order of insertion, and drops duplicates
    for (const waiter of waiters) // waiters are added at the end: the first one is the oldest
      for (const pieceIndex of waiter.pieces)
        if (!writtenPieces.has(pieceIndex)) wantedPieces.add(pieceIndex);
    return [...wantedPieces];
  }

  // a piece was just written: wake up every waiter that now has all its pieces
  function notifyWaiters(): void {
    for (let index = waiters.length - 1; index >= 0; index--) {
      // backwards: removing doesn't skip the next one
      const waiter: RangeWaiter = waiters[index];
      if (waiter.pieces.every((pieceIndex: number) => writtenPieces.has(pieceIndex))) {
        waiters.splice(index, 1);
        waiter.resolve();
      }
    }
  }

  // the download crashed: every waiter gets the error, and the list is emptied
  function rejectWaiters(): void {
    for (const waiter of waiters) waiter.reject(downloadError ?? new Error('download stopped'));
    waiters.length = 0;
  }

  // one worker = one peer: again and again, take the best piece this peer has, download it, write it
  async function runWorker({ peerConnection }: { peerConnection: PeerConnection }): Promise<void> {
    const { socket, peer, peerState } = peerConnection;
    let received: Buffer = peerConnection.received; // this peer's leftover bytes: not shared with other workers

    while (true) {
      // 1 + 2: check and mark TOGETHER, no await between them (so no other worker can take the same piece)
      const priority: PiecePriority = {
        edgePieces,
        wantedPieces: getWantedPieces(),
        playhead,
        urgentWindow: URGENT_WINDOW,
        pieceStartTimes,
        urgentStuckMs: URGENT_STUCK_MS,
      };
      const pieceIndex: number | undefined = pickPiece({
        peerState,
        donePieces,
        piecesInProgress,
        totalPieces,
        priority,
      });
      if (pieceIndex === undefined) {
        logTorrent(`peer ${peer.ip}:${peer.port} has nothing left to give`);
        break;
      }
      if (piecesInProgress.has(pieceIndex)) {
        // another worker already has it: we are helping
        const isUrgent: boolean = totalPieces - donePieces.size - piecesInProgress.size > 0; // free pieces still exist
        logTorrent(
          `${isUrgent ? 'urgent endgame' : 'endgame'}: peer ${peer.ip}:${peer.port} also downloads piece ${pieceIndex}`,
        );
      }
      const controller: AbortController = new AbortController();
      addToProgress({ pieceIndex, controller });

      // 3: download (other workers run while we wait here)
      const downloadedPiece: DownloadedPiece | null = await downloadPiece({
        socket,
        received,
        peerState,
        torrentFile,
        pieceIndex,
        maxRequestsInFlight: MAX_REQUESTS_IN_FLIGHT,
        signal: controller.signal,
      }).catch((error: Error) => {
        logTorrent(
          `piece ${pieceIndex} failed with peer ${peer.ip}:${peer.port} (${error.message})`,
        );
        return null;
      });
      removeFromProgress({ pieceIndex, controller }); // if nobody else is on it anymore, the piece is free again

      if (!downloadedPiece) return; // failed: downloadPiece already closed the socket
      received = downloadedPiece.received; // keep the bytes after this piece for the next download

      if (!downloadedPiece.piece || donePieces.has(pieceIndex))
        // canceled, or another worker won: ignore it
        continue;

      // 4: we won this piece. Claim it, stop the other workers on it (they send cancel), then write it
      donePieces.add(pieceIndex); // right away (no await before), so no other worker writes it too
      piecesInProgress
        .get(pieceIndex)
        ?.forEach((otherController: AbortController) => otherController.abort());
      piecesInProgress.delete(pieceIndex);
      pieceStartTimes.delete(pieceIndex);

      // if the disk write fails, give the piece back: it goes back to waiting and a worker downloads it again later
      const isWritten: boolean = await writePiece({
        piece: downloadedPiece.piece,
        pieceIndex,
        torrentFile,
        filesPositions,
        fileHandles,
      })
        .then(() => true)
        .catch((error: Error) => {
          logTorrent(
            `piece ${pieceIndex}: write failed (${error.message}), it goes back to waiting`,
          );
          donePieces.delete(pieceIndex);
          return false;
        });
      if (!isWritten) continue;

      writtenPieces.add(pieceIndex); // now it's really on disk: the waiters can read it
      notifyWaiters();

      downloadedBytes += downloadedPiece.piece.length;
      logTorrent(`piece ${pieceIndex} from ${peer.ip}:${peer.port}`);

      if (donePieces.size % PROGRESS_EVERY === 0 || donePieces.size === totalPieces) {
        const percent: number = Math.floor((donePieces.size / totalPieces) * 100);
        const seconds: number = (Date.now() - startTime) / 1000;
        const speed: number = downloadedBytes / seconds / 1024 / 1024; // bytes per second → MB per second
        logTorrent(
          `${donePieces.size} / ${totalPieces} pieces (${percent}%), ${speed.toFixed(1)} MB/s, ${downloadingWorkers} workers`,
        );
      }
    }
    socket.destroy(); // done with this peer
  }

  // one job = find a new peer, then run a worker with it
  async function startWorker(): Promise<void> {
    const peerConnection: PeerConnection | null = await getUnchokedPeer({
      peers: peersList,
      handshake,
      infoHash: torrentFile.infoHash,
      totalPieces,
      triedPeers,
    });
    if (!peerConnection) {
      noMorePeers = true; // every peer has been tried
      return;
    }
    downloadingWorkers += 1; // the peer is found: now this worker really downloads
    logTorrent(
      `worker started: peer ${peerConnection.peer.ip}:${peerConnection.peer.port} (${downloadingWorkers} downloading)`,
    );
    try {
      await runWorker({ peerConnection });
    } finally {
      downloadingWorkers -= 1; // always: nothing left, failure or error
    }
  }

  // launch a job WITHOUT await, keep its promise, and remove it from the Set when it ends
  function launchWorker(): void {
    const job: Promise<void> = startWorker().finally(() => activeWorkers.delete(job));
    activeWorkers.add(job);
  }

  // mark: this worker downloads this piece (create the Set if it is the first worker on it)
  function addToProgress({
    pieceIndex,
    controller,
  }: {
    pieceIndex: number;
    controller: AbortController;
  }): void {
    const workers: Set<AbortController> = piecesInProgress.get(pieceIndex) ?? new Set();
    if (workers.size === 0) pieceStartTimes.set(pieceIndex, Date.now()); // first worker on it: start the clock
    workers.add(controller);
    piecesInProgress.set(pieceIndex, workers);
  }

  // unmark: this worker stopped on this piece. If it was the last one, the piece goes back to waiting
  function removeFromProgress({
    pieceIndex,
    controller,
  }: {
    pieceIndex: number;
    controller: AbortController;
  }): void {
    const workers: Set<AbortController> | undefined = piecesInProgress.get(pieceIndex);
    if (!workers) return; // already removed (the winner removes the whole piece)
    workers.delete(controller);
    if (workers.size === 0) {
      piecesInProgress.delete(pieceIndex);
      pieceStartTimes.delete(pieceIndex);
    }
  }
}
