import { createHash } from 'node:crypto';
import { Socket } from 'node:net';
import {
  blockSize,
  connectTimeoutMs,
  handshakeLength,
  maxRequests,
  messageTypes,
  pieceTimeoutMs,
  unchokeTimeoutMs,
} from '../../constants';
import { getPieceSize } from './torrentFile';
import type { TorrentFile } from './torrentFile';
import type { Peer } from './tracker';

export type PeerConnection = {
  socket: Socket;
  address: string;
  isHandshakeDone: boolean;
  isChoked: boolean;
  isClosed: boolean;
  pieces: Set<number>;
  buffer: Buffer;
  piece: PieceInProgress | null;
  onMessage: (() => void) | null;
};

type PieceInProgress = {
  index: number;
  data: Buffer;
  receivedBlocks: Set<number>;
};

export async function connectToPeer({
  peer,
  torrentFile,
  myPeerId,
}: {
  peer: Peer;
  torrentFile: TorrentFile;
  myPeerId: string;
}): Promise<PeerConnection | null> {
  const socket: Socket = new Socket();
  const connection: PeerConnection = {
    socket,
    address: `${peer.ip}:${peer.port}`,
    isHandshakeDone: false,
    isChoked: true,
    isClosed: false,
    pieces: new Set(),
    buffer: Buffer.alloc(0),
    piece: null,
    onMessage: null,
  };

  socket.on('data', (data: Buffer) => {
    connection.buffer = Buffer.concat([connection.buffer, data]);
    readMessages({ connection, torrentFile });
  });
  socket.on('error', () => socket.destroy());
  socket.on('close', () => {
    connection.isClosed = true;
    connection.onMessage?.();
  });

  try {
    socket.connect(peer.port, peer.ip, () =>
      socket.write(createHandshake({ torrentFile, myPeerId })),
    );
    await waitUntil({
      connection,
      timeoutMs: connectTimeoutMs,
      isDone: () => connection.isHandshakeDone,
    });
    socket.write(createMessage({ type: messageTypes.interested, payload: Buffer.alloc(0) }));
    await waitUntil({
      connection,
      timeoutMs: unchokeTimeoutMs,
      isDone: () => !connection.isChoked,
    });
    return connection;
  } catch {
    socket.destroy();
    return null;
  }
}

export async function downloadPiece({
  connection,
  torrentFile,
  pieceIndex,
}: {
  connection: PeerConnection;
  torrentFile: TorrentFile;
  pieceIndex: number;
}): Promise<Buffer> {
  const pieceSize: number = getPieceSize({ torrentFile, pieceIndex });
  const totalBlocks: number = Math.ceil(pieceSize / blockSize);
  const piece: PieceInProgress = {
    index: pieceIndex,
    data: Buffer.alloc(pieceSize),
    receivedBlocks: new Set(),
  };
  const requestedBlocks: Set<number> = new Set();
  connection.piece = piece;

  function sendRequests(): void {
    for (const begin of piece.receivedBlocks) requestedBlocks.delete(begin);
    if (connection.isChoked) {
      requestedBlocks.clear();
      return;
    }
    for (
      let begin = 0;
      begin < pieceSize && requestedBlocks.size < maxRequests;
      begin += blockSize
    ) {
      if (piece.receivedBlocks.has(begin) || requestedBlocks.has(begin)) continue;
      const length: number = Math.min(blockSize, pieceSize - begin);
      connection.socket.write(createRequestMessage({ pieceIndex, begin, length }));
      requestedBlocks.add(begin);
    }
  }

  try {
    await waitUntil({
      connection,
      timeoutMs: pieceTimeoutMs,
      isDone: () => {
        if (piece.receivedBlocks.size === totalBlocks) return true;
        sendRequests();
        return false;
      },
    });
  } finally {
    connection.piece = null;
  }

  const hash: Buffer = createHash('sha1').update(piece.data).digest();
  const expectedHash: Buffer = torrentFile.pieceHashes.subarray(
    pieceIndex * 20,
    pieceIndex * 20 + 20,
  );
  if (!hash.equals(expectedHash)) throw new Error(`piece ${pieceIndex}: wrong data (SHA-1)`);
  return piece.data;
}

function waitUntil({
  connection,
  timeoutMs,
  isDone,
}: {
  connection: PeerConnection;
  timeoutMs: number;
  isDone: () => boolean;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    function finish(error?: Error): void {
      clearTimeout(timer);
      connection.onMessage = null;
      if (error) reject(error);
      else resolve();
    }
    const timer: NodeJS.Timeout = setTimeout(() => finish(new Error('timeout')), timeoutMs);

    connection.onMessage = () => {
      if (connection.isClosed) finish(new Error('the peer closed the connection'));
      else if (isDone()) finish();
    };
    connection.onMessage();
  });
}

function readMessages({
  connection,
  torrentFile,
}: {
  connection: PeerConnection;
  torrentFile: TorrentFile;
}): void {
  if (!connection.isHandshakeDone) {
    if (connection.buffer.length < handshakeLength) return;
    if (!connection.buffer.subarray(28, 48).equals(torrentFile.infoHash)) {
      connection.socket.destroy();
      return;
    }
    connection.isHandshakeDone = true;
    connection.buffer = connection.buffer.subarray(handshakeLength);
  }

  while (connection.buffer.length >= 4) {
    const length: number = connection.buffer.readUInt32BE(0);
    if (connection.buffer.length < 4 + length) break;
    const message: Buffer = connection.buffer.subarray(4, 4 + length);
    connection.buffer = connection.buffer.subarray(4 + length);
    if (length > 0)
      handleMessage({ connection, torrentFile, type: message[0], payload: message.subarray(1) });
  }
  connection.onMessage?.();
}

function handleMessage({
  connection,
  torrentFile,
  type,
  payload,
}: {
  connection: PeerConnection;
  torrentFile: TorrentFile;
  type: number;
  payload: Buffer;
}): void {
  if (type === messageTypes.choke) connection.isChoked = true;
  if (type === messageTypes.unchoke) connection.isChoked = false;

  if (type === messageTypes.have && payload.length === 4) {
    const pieceIndex: number = payload.readUInt32BE(0);
    if (pieceIndex < torrentFile.totalPieces) connection.pieces.add(pieceIndex);
  }

  if (type === messageTypes.bitfield)
    for (let pieceIndex = 0; pieceIndex < torrentFile.totalPieces; pieceIndex++) {
      const byte: number = payload[Math.floor(pieceIndex / 8)] ?? 0;
      if (byte & (128 >> (pieceIndex % 8))) connection.pieces.add(pieceIndex);
    }

  if (type === messageTypes.piece && payload.length > 8 && connection.piece) {
    const piece: PieceInProgress = connection.piece;
    const pieceIndex: number = payload.readUInt32BE(0);
    const begin: number = payload.readUInt32BE(4);
    const block: Buffer = payload.subarray(8);
    if (pieceIndex !== piece.index || begin + block.length > piece.data.length) return;
    block.copy(piece.data, begin);
    piece.receivedBlocks.add(begin);
  }
}

function createHandshake({
  torrentFile,
  myPeerId,
}: {
  torrentFile: TorrentFile;
  myPeerId: string;
}): Buffer {
  return Buffer.concat([
    Buffer.from([19]),
    Buffer.from('BitTorrent protocol'),
    Buffer.alloc(8),
    torrentFile.infoHash,
    Buffer.from(myPeerId),
  ]);
}

function createRequestMessage({
  pieceIndex,
  begin,
  length,
}: {
  pieceIndex: number;
  begin: number;
  length: number;
}): Buffer {
  const payload: Buffer = Buffer.alloc(12);
  payload.writeUInt32BE(pieceIndex, 0);
  payload.writeUInt32BE(begin, 4);
  payload.writeUInt32BE(length, 8);
  return createMessage({ type: messageTypes.request, payload });
}

function createMessage({ type, payload }: { type: number; payload: Buffer }): Buffer {
  const header: Buffer = Buffer.alloc(5);
  header.writeUInt32BE(1 + payload.length, 0);
  header.writeUInt8(type, 4);
  return Buffer.concat([header, payload]);
}
