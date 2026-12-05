import { createHash } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { Socket } from 'node:net';
import { loadBencode } from './bencode';
import {
  createAnnounceRequest,
  createCancelMessage,
  createConnectRequest,
  createInterestedMessage,
  createRequestMessage,
  createTransactionId,
  getPeersFromCompact,
  getPieceHash,
  getPieceSize,
  getTrackerUrls,
  logTorrent,
  readMessages,
} from './utils';
import type { DecodedTorrentFile, Peer, PeerState } from './utils';
import type { Socket as UdpSocket } from 'node:dgram';

export type TrackerResponse = {
  interval: number;
  peers: Uint8Array;
  'failure reason'?: Uint8Array;
};

export type PeerConnection = {
  socket: Socket;
  peer: Peer;
  remotePeerId: string;
  received: Buffer;
  peerState: PeerState;
};

export type Handshake = {
  remotePeerId: string;
  received: Buffer;
};

export type DownloadedPiece = {
  piece: Buffer | null; // the whole piece, verified with SHA-1 (null = canceled: another worker got it first)
  received: Buffer; // bytes left after the piece (start of the next message): give them to the next download
};

export const TIMEOUT_MS: number = 5000;
const UNCHOKE_TIMEOUT_MS: number = 15000; // some peers take a while before unchoking
const PIECE_TIMEOUT_MS: number = 30000; // a whole piece (16 blocks) can take a while with a slow peer

const PORT: number = 6881; // the port we tell the trackers
const TRACKER_TIMEOUT_MS: number = 4000; // how long we wait for one tracker reply
const UDP_ATTEMPTS: number = 2; // UDP can lose a message: send it again once
const CONNECT_ACTION: number = 0;
const ANNOUNCE_ACTION: number = 1;
const ERROR_ACTION: number = 3;

// asks ALL the trackers at the same time (HTTP + UDP), and merges their peers without duplicates (same ip:port)
export async function getPeersFromTrackers({
  torrentFile,
  myPeerId,
}: {
  torrentFile: DecodedTorrentFile;
  myPeerId: string;
}): Promise<Peer[]> {
  const trackerUrls: string[] = getTrackerUrls({ torrentFile });
  const left: number = torrentFile.info.files.reduce((total, file) => total + file.length, 0);

  // allSettled (not all): a dead tracker gives "rejected", it doesn't stop the others
  const results: PromiseSettledResult<Peer[]>[] = await Promise.allSettled(
    trackerUrls.map((trackerUrl: string) =>
      getPeersFromTracker({ trackerUrl, infoHash: torrentFile.infoHash, myPeerId, left }),
    ),
  );

  const uniquePeers: Map<string, Peer> = new Map(); // key "ip:port" → the same peer from 2 trackers is kept once
  results.forEach((result: PromiseSettledResult<Peer[]>, index: number) => {
    if (result.status === 'rejected') {
      logTorrent(
        `tracker ${trackerUrls[index]}: failed (${result.reason instanceof Error ? result.reason.message : String(result.reason)})`,
      );
      return;
    }
    logTorrent(`tracker ${trackerUrls[index]}: ${result.value.length} peers`);
    for (const peer of result.value) uniquePeers.set(`${peer.ip}:${peer.port}`, peer);
  });

  logTorrent(`total: ${uniquePeers.size} unique peers`);
  if (uniquePeers.size === 0) throw new Error('No tracker gave us any peer');
  return [...uniquePeers.values()];
}

// one tracker: choose the way to ask from the start of the url
function getPeersFromTracker({
  trackerUrl,
  infoHash,
  myPeerId,
  left,
}: {
  trackerUrl: string;
  infoHash: Buffer;
  myPeerId: string;
  left: number;
}): Promise<Peer[]> {
  const protocol: string = new URL(trackerUrl).protocol;
  if (protocol === 'http:' || protocol === 'https:')
    return getPeersFromHttpTracker({ trackerUrl, infoHash, myPeerId, left });
  if (protocol === 'udp:') return getPeersFromUdpTracker({ trackerUrl, infoHash, myPeerId, left });
  return Promise.reject(new Error(`${protocol} not supported`)); // wss: = WebTorrent (browser peers), not for TCP
}

// HTTP tracker: one GET with everything in the url, the answer is bencode
async function getPeersFromHttpTracker({
  trackerUrl,
  infoHash,
  myPeerId,
  left,
}: {
  trackerUrl: string;
  infoHash: Buffer;
  myPeerId: string;
  left: number;
}): Promise<Peer[]> {
  const infoHashEncoded: string = [...infoHash]
    .map((byte) => '%' + byte.toString(16).padStart(2, '0'))
    .join('');
  const params = new URLSearchParams({
    peer_id: myPeerId,
    port: String(PORT),
    uploaded: '0',
    downloaded: '0',
    left: String(left),
    compact: '1',
  });

  const url: string = `${trackerUrl}?info_hash=${infoHashEncoded}&${params.toString()}`;
  const response: Response = await fetch(url, {
    signal: AbortSignal.timeout(TRACKER_TIMEOUT_MS * UDP_ATTEMPTS),
  });

  if (!response.ok) throw new Error(`HTTP error: ${response.status} ${response.statusText}`);
  const body: Uint8Array = new Uint8Array(await response.arrayBuffer());
  const bencode = await loadBencode();
  const bodyBencode: TrackerResponse = bencode.decode(body);

  if (bodyBencode['failure reason']) {
    const reason: string = new TextDecoder('utf-8').decode(bodyBencode['failure reason']);
    throw new Error(`tracker error: ${reason}`);
  }
  return getPeersFromCompact({ peers: bodyBencode.peers });
}

// UDP tracker: 2 postcards. 1) connect → get a ticket (connection_id)  2) announce with the ticket → get the peers
async function getPeersFromUdpTracker({
  trackerUrl,
  infoHash,
  myPeerId,
  left,
}: {
  trackerUrl: string;
  infoHash: Buffer;
  myPeerId: string;
  left: number;
}): Promise<Peer[]> {
  const { hostname, port } = new URL(trackerUrl);
  const socket: UdpSocket = createSocket('udp4');

  try {
    // 1: connect. Reply = [action: 4][transaction_id: 4][connection_id: 8]
    const connectTransactionId: number = createTransactionId();
    const connectResponse: Buffer = await sendUdpMessage({
      socket,
      message: createConnectRequest({ transactionId: connectTransactionId }),
      hostname,
      port: Number(port),
      transactionId: connectTransactionId,
    });
    if (connectResponse.length < 16 || connectResponse.readUInt32BE(0) !== CONNECT_ACTION)
      throw new Error('bad connect reply');
    const connectionId: Buffer = connectResponse.subarray(8, 16);

    // 2: announce. Reply = [action: 4][transaction_id: 4][interval: 4][leechers: 4][seeders: 4][peers: 6 bytes each...]
    const announceTransactionId: number = createTransactionId();
    const announceRequest: Buffer = createAnnounceRequest({
      connectionId,
      transactionId: announceTransactionId,
      infoHash,
      myPeerId,
      left,
      port: PORT,
    });
    const announceResponse: Buffer = await sendUdpMessage({
      socket,
      message: announceRequest,
      hostname,
      port: Number(port),
      transactionId: announceTransactionId,
    });
    if (announceResponse.length < 20 || announceResponse.readUInt32BE(0) !== ANNOUNCE_ACTION)
      throw new Error('bad announce reply');

    return getPeersFromCompact({ peers: announceResponse.subarray(20) }); // same 6-byte format as HTTP
  } finally {
    socket.close();
  }
}

// sends one UDP postcard and waits for the reply with OUR transaction_id. A postcard can get lost: try again UDP_ATTEMPTS times
async function sendUdpMessage({
  socket,
  message,
  hostname,
  port,
  transactionId,
}: {
  socket: UdpSocket;
  message: Buffer;
  hostname: string;
  port: number;
  transactionId: number;
}): Promise<Buffer> {
  for (let attempt = 1; attempt <= UDP_ATTEMPTS; attempt++) {
    const response: Buffer | null = await new Promise<Buffer | null>((resolve, reject) => {
      const timer: NodeJS.Timeout = setTimeout(() => {
        cleanup();
        resolve(null); // no reply: lost postcard or dead tracker
      }, TRACKER_TIMEOUT_MS);

      const cleanup = (): void => {
        clearTimeout(timer);
        socket.removeAllListeners('message');
        socket.removeAllListeners('error');
      };

      socket.on('message', (reply: Buffer) => {
        if (reply.length < 8 || reply.readUInt32BE(4) !== transactionId) return; // not the reply to this postcard: ignore it
        cleanup();
        if (reply.readUInt32BE(0) === ERROR_ACTION)
          // action 3 = the tracker says no, the text comes after byte 8
          reject(new Error(`tracker error: ${reply.subarray(8).toString()}`));
        else resolve(reply);
      });

      socket.on('error', (error: Error) => {
        // example: ENOTFOUND, the hostname doesn't exist anymore
        cleanup();
        reject(error);
      });

      socket.send(message, port, hostname);
    });
    if (response) return response;
  }
  throw new Error(`no reply after ${UDP_ATTEMPTS} tries`);
}

export async function getUnchokedPeer({
  peers,
  handshake,
  infoHash,
  totalPieces,
  triedPeers,
}: {
  peers: Peer[];
  handshake: Buffer;
  infoHash: Buffer;
  totalPieces: number;
  triedPeers: Set<string>;
}): Promise<PeerConnection | null> {
  for (let index = 0; index < peers.length; index++) {
    const peer: Peer = peers[index];
    const peerKey: string = `${peer.ip}:${peer.port}`;

    if (triedPeers.has(peerKey))
      // already tried (worked or failed): don't use it again
      continue;
    triedPeers.add(peerKey);

    const socket: Socket | null = await connectToPeer({ peer }).catch((error: Error) => {
      logTorrent(`❌ not connected to peer ${peer.ip}:${peer.port} (${error.message})`);
      return null;
    });
    if (!socket) continue;
    logTorrent(`✅ connected to peer ${peer.ip}:${peer.port}`);

    const handShake: Handshake | null = await getHandshake({ socket, handshake, infoHash }).catch(
      (error: Error) => {
        logTorrent(`handshake failed with peer ${peer.ip}:${peer.port} (${error.message})`);
        return null;
      },
    );
    if (!handShake) continue;
    logTorrent(
      `handshake OK with peer ${peer.ip}:${peer.port}, peer id: ${handShake.remotePeerId}`,
    );

    const peerState: PeerState = { isChoked: true, pieces: new Set() }; // every peer starts choked, with no known pieces
    const received: Buffer | null = await getUnchoke({
      socket,
      received: handShake.received,
      peerState,
      totalPieces,
    }).catch((error: Error) => {
      logTorrent(`no unchoke from peer ${peer.ip}:${peer.port} (${error.message})`);
      return null;
    });
    if (!received) continue;

    return { socket, peer, remotePeerId: handShake.remotePeerId, received, peerState };
  }
  return null;
}

function connectToPeer({ peer }: { peer: Peer }): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket: Socket = new Socket();
    socket.setTimeout(TIMEOUT_MS);

    socket.once('connect', () => {
      socket.setTimeout(0);
      socket.removeAllListeners('error');
      socket.removeAllListeners('timeout');
      resolve(socket);
    });
    socket.once('error', (error: Error) => {
      socket.destroy();
      reject(error);
    });
    socket.once('timeout', () => {
      socket.destroy();
      reject(new Error(`Timeout connecting to ${peer.ip}:${peer.port}`));
    });
    socket.connect(peer.port, peer.ip);
  });
}

function getHandshake({
  socket,
  handshake,
  infoHash,
}: {
  socket: Socket;
  handshake: Buffer;
  infoHash: Buffer;
}): Promise<Handshake> {
  const HANDSHAKE_LENGTH: number = 68;

  return new Promise((resolve, reject) => {
    let received: Buffer = Buffer.alloc(0);

    const cleanup = () => {
      socket.setTimeout(0);
      socket.pause();
      socket.removeAllListeners('data');
      socket.removeAllListeners('error');
      socket.removeAllListeners('timeout');
      socket.removeAllListeners('close');
    };
    const fail = (error: Error) => {
      cleanup();
      socket.destroy();
      reject(error);
    };

    socket.setTimeout(TIMEOUT_MS);
    socket.on('data', (data: Buffer) => {
      received = Buffer.concat([received, data]);
      if (received.length < HANDSHAKE_LENGTH) return;

      const handshakeReply: Buffer = received.subarray(0, HANDSHAKE_LENGTH);
      const protocolLength: number = handshakeReply[0];
      const protocol: string = handshakeReply.subarray(1, 20).toString();
      const replyInfoHash: Buffer = handshakeReply.subarray(28, 48);

      if (protocolLength !== 19 || protocol !== 'BitTorrent protocol')
        return fail(new Error('invalid handshake: not the BitTorrent protocol'));
      if (!replyInfoHash.equals(infoHash))
        return fail(new Error('invalid handshake: infoHash does not match'));

      cleanup();
      resolve({
        remotePeerId: handshakeReply.subarray(48, 68).toString(),
        received: received.subarray(HANDSHAKE_LENGTH),
      });
    });
    socket.once('error', (error: Error) => fail(error));
    socket.once('timeout', () => fail(new Error('no answer from peer')));
    socket.once('close', () => fail(new Error('peer closed the connection')));
    socket.write(handshake);
  });
}

function getUnchoke({
  socket,
  received,
  peerState,
  totalPieces,
}: {
  socket: Socket;
  received: Buffer;
  peerState: PeerState;
  totalPieces: number;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => fail(new Error(`no unchoke after ${UNCHOKE_TIMEOUT_MS / 1000}s`)),
      UNCHOKE_TIMEOUT_MS,
    );

    const cleanup = () => {
      clearTimeout(timer);
      socket.pause();
      socket.removeAllListeners('data');
      socket.removeAllListeners('error');
      socket.removeAllListeners('close');
    };
    const fail = (error: Error) => {
      cleanup();
      socket.destroy();
      reject(error);
    };
    const checkUnchoked = () => {
      if (peerState.isChoked) return;
      cleanup();
      resolve(received);
    };

    socket.on('data', (data: Buffer) => {
      received = readMessages({
        received: Buffer.concat([received, data]),
        peerState,
        totalPieces,
      });
      checkUnchoked();
    });
    socket.once('error', (error: Error) => fail(error));
    socket.once('close', () => fail(new Error('peer closed the connection')));

    socket.write(createInterestedMessage());
    logTorrent('sent interested');

    received = readMessages({ received, peerState, totalPieces });
    checkUnchoked();
    socket.resume();
  });
}

// ask the peer for every block of one piece, keeping up to maxRequestsInFlight requests waiting at the same time.
// Resolves with the whole piece once all its bytes arrived.
export function downloadPiece({
  socket,
  received,
  peerState,
  torrentFile,
  pieceIndex,
  maxRequestsInFlight,
  signal,
}: {
  socket: Socket;
  received: Buffer;
  peerState: PeerState;
  torrentFile: DecodedTorrentFile;
  pieceIndex: number;
  maxRequestsInFlight: number;
  signal: AbortSignal;
}): Promise<DownloadedPiece> {
  const BLOCK_SIZE: number = 16384; // 16 KB: the size every peer accepts
  const totalPieces: number = torrentFile.info.pieces.length / 20;
  const pieceSize: number = getPieceSize({ torrentFile, pieceIndex });

  return new Promise((resolve, reject) => {
    if (!peerState.pieces.has(pieceIndex))
      return reject(new Error(`peer does not have piece ${pieceIndex}`));
    if (signal.aborted)
      // another worker already got this piece
      return resolve({ piece: null, received });

    peerState.pieceDownload = {
      index: pieceIndex,
      data: Buffer.alloc(pieceSize),
      receivedBytes: 0,
      receivedBlocks: new Set(),
    };
    const pieceDownload = peerState.pieceDownload;
    const pendingBlocks: Set<number> = new Set(); // begin of every block requested but not received yet (= in flight)

    // a hard deadline for the whole piece: socket.setTimeout would restart on every byte or keep-alive
    const timer = setTimeout(
      () => fail(new Error(`piece ${pieceIndex} not complete after ${PIECE_TIMEOUT_MS / 1000}s`)),
      PIECE_TIMEOUT_MS,
    );

    const cleanup = () => {
      clearTimeout(timer); // the piece is finished (or failed): the timer must not fire later
      socket.pause();
      socket.removeAllListeners('data');
      socket.removeAllListeners('error');
      socket.removeAllListeners('close');
      signal.removeEventListener('abort', handleAbort);
      peerState.pieceDownload = undefined;
    };
    const fail = (error: Error) => {
      cleanup();
      socket.destroy();
      reject(error);
    };

    // endgame: another worker finished this piece first. Tell the peer to stop sending our blocks (cancel),
    // and stop here WITHOUT closing the socket: this peer is fine, the worker keeps using it
    const handleAbort = () => {
      pendingBlocks.forEach((begin: number) =>
        socket.write(
          createCancelMessage({
            index: pieceIndex,
            begin,
            length: Math.min(BLOCK_SIZE, pieceSize - begin),
          }),
        ),
      );
      logTorrent(
        `piece ${pieceIndex}: sent ${pendingBlocks.size} cancel(s), another worker was faster`,
      );
      cleanup();
      resolve({ piece: null, received });
    };
    signal.addEventListener('abort', handleAbort, { once: true });

    // send requests until maxRequestsInFlight are waiting, skipping blocks already received or already asked
    const sendRequests = () => {
      if (peerState.isChoked) return;
      for (
        let begin = 0;
        begin < pieceSize && pendingBlocks.size < maxRequestsInFlight;
        begin += BLOCK_SIZE
      ) {
        if (pieceDownload.receivedBlocks.has(begin) || pendingBlocks.has(begin)) continue;
        const length: number = Math.min(BLOCK_SIZE, pieceSize - begin); // the last block can be smaller
        socket.write(createRequestMessage({ index: pieceIndex, begin, length }));
        pendingBlocks.add(begin);
      }
    };

    // after reading messages: update what is in flight, finish or ask for more
    const handleProgress = () => {
      pieceDownload.receivedBlocks.forEach((begin: number) => pendingBlocks.delete(begin));
      if (peerState.isChoked) pendingBlocks.clear(); // a choked peer drops our waiting requests: ask them again after the next unchoke

      if (pieceDownload.receivedBytes === pieceSize) {
        // the piece is complete: check it is the real data before using it
        const hash: Buffer = createHash('sha1').update(pieceDownload.data).digest();
        const expectedHash: Buffer = getPieceHash({ torrentFile, pieceIndex });

        if (!hash.equals(expectedHash))
          return fail(
            new Error(
              `piece ${pieceIndex} hash does not match (got ${hash.toString('hex')}, expected ${expectedHash.toString('hex')})`,
            ),
          );

        cleanup();
        resolve({ piece: pieceDownload.data, received });
        return;
      }
      sendRequests();
    };

    socket.on('data', (data: Buffer) => {
      received = readMessages({
        received: Buffer.concat([received, data]),
        peerState,
        totalPieces,
      });
      handleProgress();
    });
    socket.once('error', (error: Error) => fail(error));
    socket.once('close', () => fail(new Error('peer closed the connection')));

    received = readMessages({ received, peerState, totalPieces }); // bytes already waiting since the unchoke
    handleProgress();
    socket.resume();
  });
}
