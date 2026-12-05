import { createHash, randomBytes } from 'node:crypto';
import { extname, resolve, sep } from 'node:path';
import z from 'zod';
import type { Bencode } from './bencode';

// bencode gives text as bytes (Uint8Array), never as string
const BytesSchema = z.instanceof(Uint8Array);

// the shape a .torrent must have. It comes from the internet now: never trust it.
// optional fields with a bad shape are just ignored (.catch), a bad info dict rejects the whole torrent
const BencodedTorrentFileSchema = z.object({
  announce: BytesSchema.optional().catch(undefined),
  'announce-list': z.array(z.array(BytesSchema)).optional().catch(undefined),
  comment: BytesSchema.optional().catch(undefined),
  'created by': BytesSchema.optional().catch(undefined),
  encoding: BytesSchema.optional().catch(undefined),
  'url-list': z
    .union([BytesSchema, z.array(BytesSchema)])
    .optional()
    .catch(undefined), // 1 url or a list
  info: z.object({
    name: BytesSchema,
    'piece length': z.number().int().positive(),
    pieces: BytesSchema,
    length: z.number().int().nonnegative().optional(), // single-file torrent: the size of its only file
    files: z // multi-file torrent: every file
      .array(
        z.object({ length: z.number().int().nonnegative(), path: z.array(BytesSchema).min(1) }),
      )
      .min(1)
      .optional(),
  }),
});

export type BencodedTorrentFile = z.infer<typeof BencodedTorrentFileSchema>;

export type TorrentFile = {
  length: number;
  path: string[];
};

export type TorrentInfo = {
  name: string;
  files: TorrentFile[];
  'piece length': number;
  pieces: Uint8Array;
};

export type DecodedTorrentFile = {
  announce: string;
  'announce-list': string[][];
  comment: string;
  'created by': string;
  encoding: string;
  'url-list': string[];
  info: TorrentInfo;
  infoHash: Buffer;
  infoHashHex: string;
};

export type Peer = {
  ip: string;
  port: number;
};

export type PeerMessage = {
  size: number;
  type?: number;
  payload: Buffer;
};

export type PieceDownload = {
  index: number;
  data: Buffer;
  receivedBytes: number; // how many bytes of the piece we have so far
  receivedBlocks: Set<number>; // begin of every block already received (to not count a block twice)
};

export type PeerState = {
  isChoked: boolean;
  pieces: Set<number>;
  pieceDownload?: PieceDownload; // the piece we are downloading from this peer, if any
};

export type CutMessages = {
  messages: PeerMessage[];
  rest: Buffer;
};

export type FilePosition = {
  path: string;
  length: number;
  start: number; // first byte of the file inside all the torrent data
  end: number; // first byte after the file (not included)
};

export type PiecePart = {
  path: string; // which file
  pieceStart: number; // from where in the piece
  pieceEnd: number; // to where in the piece (not included)
  filePosition: number; // where to write inside the file
};

export type PiecePriority = {
  edgePieces: number[]; // first + last pieces of the video: the player reads its index (moov) there
  wantedPieces: number[]; // every piece a viewer is WAITING for right now (all viewers, oldest request first)
  playhead: number; // the piece where the viewer is watching
  urgentWindow: number; // how many pieces after the playhead are urgent
  pieceStartTimes: Map<number, number>; // piece in progress → when its first worker started it
  urgentStuckMs: number; // an urgent piece slower than this gets a 2nd worker
};

const VIDEO_EXTENSIONS: string[] = ['.mp4', '.m4v', '.mkv', '.webm', '.avi', '.mov'];

// used when a torrent has no tracker we can talk to (none, or only wss:// = browser trackers)
const FALLBACK_TRACKER_URLS: string[] = [
  'udp://tracker.opentrackr.org:1337/announce',
  'udp://open.demonii.com:1337/announce',
  'udp://open.stealth.si:80/announce',
  'udp://exodus.desync.com:6969/announce',
  'udp://tracker.torrent.eu.org:451/announce',
];

const MESSAGE_NAMES: Record<number, string> = {
  0: 'choke',
  1: 'unchoke',
  2: 'interested',
  3: 'not interested',
  4: 'have',
  5: 'bitfield',
  6: 'request',
  7: 'piece',
  8: 'cancel',
};

// bencode is passed in: it is loaded with an async import() (see bencode.ts), and this function stays sync.
// fileBencode = whatever bencode.decode gave: checked here. Throws if the torrent is broken or unsafe
export function getDcodedTorrentFileFromBencode({
  fileBencode,
  bencode,
}: {
  fileBencode: unknown;
  bencode: Bencode;
}): DecodedTorrentFile {
  const parsedTorrent = BencodedTorrentFileSchema.safeParse(fileBencode);
  if (!parsedTorrent.success) {
    const issue = parsedTorrent.error.issues[0];
    throw new Error(`not a valid .torrent (${issue?.path.join('.')}: ${issue?.message})`);
  }
  const torrent: BencodedTorrentFile = parsedTorrent.data;

  // the info hash = SHA-1 of the info dict EXACTLY as received: zod drops the keys it doesn't know
  // (md5sum, private...), so hash the original one, not the parsed one
  const { info: originalInfo } = z.object({ info: z.unknown() }).parse(fileBencode);
  const infoHash: Buffer = createHash('sha1').update(bencode.encode(originalInfo)).digest();

  const utfDecoder = new TextDecoder('utf-8');
  const name: string = utfDecoder.decode(torrent.info.name);
  const urlList: Uint8Array[] = [torrent['url-list'] ?? []].flat();

  const torrentFile: DecodedTorrentFile = {
    announce: torrent.announce ? utfDecoder.decode(torrent.announce) : '',
    'announce-list': (torrent['announce-list'] ?? []).map((tier) =>
      tier.map((announce) => utfDecoder.decode(announce)),
    ),
    comment: torrent.comment ? utfDecoder.decode(torrent.comment) : '',
    'created by': torrent['created by'] ? utfDecoder.decode(torrent['created by']) : '',
    encoding: torrent.encoding ? utfDecoder.decode(torrent.encoding) : '',
    'url-list': urlList.map((url) => utfDecoder.decode(url)),
    info: {
      name,
      files: getTorrentFiles({ info: torrent.info, name, utfDecoder }),
      'piece length': torrent.info['piece length'],
      pieces: torrent.info.pieces,
    },
    infoHash,
    infoHashHex: infoHash.toString('hex'),
  };
  checkTorrentFile({ torrentFile });
  return torrentFile;
}

// multi-file: the files list. single-file (no "files", only "length"): 1 file, named like the torrent
function getTorrentFiles({
  info,
  name,
  utfDecoder,
}: {
  info: BencodedTorrentFile['info'];
  name: string;
  utfDecoder: TextDecoder;
}): TorrentFile[] {
  if (info.files)
    return info.files.map((file) => ({
      length: file.length,
      path: file.path.map((part) => utfDecoder.decode(part)),
    }));
  if (info.length !== undefined) return [{ length: info.length, path: [name] }];
  throw new Error('not a valid .torrent (no "files" and no "length")');
}

// a torrent from the internet can lie. Throws if it can't be downloaded safely and streamed
function checkTorrentFile({ torrentFile }: { torrentFile: DecodedTorrentFile }): void {
  const HASH_LENGTH: number = 20;
  const { files, pieces } = torrentFile.info;
  const pieceLength: number = torrentFile.info['piece length'];
  const totalLength: number = files.reduce((total, file) => total + file.length, 0);

  // 1: path traversal. "../../.ssh/key" or "/etc/passwd" would be written OUTSIDE the download folder
  const FAKE_ROOT: string = resolve('/download-folder');
  for (const file of files) {
    const isSafe: boolean =
      file.path.every(isSafePathPart) &&
      resolve(FAKE_ROOT, ...file.path).startsWith(FAKE_ROOT + sep);
    if (!isSafe) throw new Error(`unsafe file path in the torrent: ${JSON.stringify(file.path)}`);
  }

  // 2: the pieces must cover exactly all the bytes: 1 fingerprint (20 bytes) per piece
  if (totalLength === 0) throw new Error('the torrent is empty');
  if (pieces.length % HASH_LENGTH !== 0)
    throw new Error(`broken torrent: pieces is ${pieces.length} bytes (not a multiple of 20)`);
  const expectedPieces: number = Math.ceil(totalLength / pieceLength);
  if (pieces.length / HASH_LENGTH !== expectedPieces)
    throw new Error(
      `broken torrent: ${pieces.length / HASH_LENGTH} pieces instead of ${expectedPieces}`,
    );

  // 3: something to stream: the biggest file (the one we will play) must be a video
  const videoFile: FilePosition = getVideoFile({
    filesPositions: getFilesPositions({ torrentFile }),
  });
  if (!VIDEO_EXTENSIONS.includes(extname(videoFile.path).toLowerCase()))
    throw new Error(`no video in the torrent (biggest file: ${videoFile.path})`);
}

// one folder or file name: not empty, not "." or "..", no "/" "\" or null byte inside
function isSafePathPart(part: string): boolean {
  return part !== '' && part !== '.' && part !== '..' && !/[/\\\0]/.test(part);
}

// our own peer id (20 bytes): "-HT0001-" = our program name + version, then random. Not the user, not a peer: it is US
export function createMyPeerId(): string {
  return `-HT0001-${randomBytes(6).toString('hex')}`;
}

export function getPeersFromCompact({ peers }: { peers: Uint8Array }): Peer[] {
  const PEER_SIZE: number = 6;
  const peersBuffer: Buffer = Buffer.from(peers);
  const result: Peer[] = [];

  for (let offset = 0; offset + PEER_SIZE <= peersBuffer.length; offset += PEER_SIZE) {
    const ip: string = [...peersBuffer.subarray(offset, offset + 4)].join('.');
    const port: number = peersBuffer.readUInt16BE(offset + 4);
    result.push({ ip, port });
  }

  return result;
}

export function createHandshake({
  infoHash,
  myPeerId,
}: {
  infoHash: Buffer;
  myPeerId: string;
}): Buffer {
  const PROTOCOL: string = 'BitTorrent protocol';

  const protocolLength: Buffer = Buffer.from([PROTOCOL.length]);
  const protocol: Buffer = Buffer.from(PROTOCOL);
  const reserved: Buffer = Buffer.alloc(8);
  const myPeerIdBuffer: Buffer = Buffer.from(myPeerId);
  const handshake: Buffer = Buffer.concat([
    protocolLength,
    protocol,
    reserved,
    infoHash,
    myPeerIdBuffer,
  ]);

  if (handshake.length !== 68)
    throw new Error(`Invalid handshake length: ${handshake.length} bytes instead of 68`);
  return handshake;
}

export function getMessagesFromBuffer({ received }: { received: Buffer }): CutMessages {
  const SIZE_LENGTH: number = 4;
  const messages: PeerMessage[] = [];
  let rest: Buffer = received;

  while (rest.length >= SIZE_LENGTH) {
    const size: number = rest.readUInt32BE(0);
    const totalLength: number = SIZE_LENGTH + size;

    if (rest.length < totalLength) break;

    const message: Buffer = rest.subarray(0, totalLength);
    rest = rest.subarray(totalLength);

    const peerMessage: PeerMessage = { size, payload: message.subarray(SIZE_LENGTH + 1) };
    if (size > 0) peerMessage.type = message[SIZE_LENGTH];
    messages.push(peerMessage);
  }

  return { messages, rest };
}

export function readMessages({
  received,
  peerState,
  totalPieces,
}: {
  received: Buffer;
  peerState: PeerState;
  totalPieces: number;
}): Buffer {
  const CHOKE_TYPE: number = 0;
  const UNCHOKE_TYPE: number = 1;
  const HAVE_TYPE: number = 4;
  const BITFIELD_TYPE: number = 5;
  const PIECE_TYPE: number = 7;
  const BLOCK_SIZE: number = 16384; // same size as the requests in downloadPiece
  const { messages, rest } = getMessagesFromBuffer({ received });

  messages.forEach((message: PeerMessage) => {
    if (message.type === undefined) return;

    if (message.type === UNCHOKE_TYPE) {
      peerState.isChoked = false;
      logTorrent('peer unchoked us: we can request pieces');
    }
    if (message.type === CHOKE_TYPE) {
      peerState.isChoked = true;
      logTorrent('peer choked us: stop requesting pieces');
    }
    if (message.type === BITFIELD_TYPE) {
      const expectedLength: number = Math.ceil(totalPieces / 8);
      if (message.payload.length !== expectedLength) {
        logTorrent(
          `broken bitfield: ${message.payload.length} bytes instead of ${expectedLength}, ignored`,
        );
        return;
      }
      peerState.pieces = getPiecesFromBitfield({ bitfield: message.payload, totalPieces });
      logTorrent(`peer has ${peerState.pieces.size} / ${totalPieces} pieces`);
    }
    if (message.type === HAVE_TYPE) {
      if (message.payload.length !== 4) {
        logTorrent(`broken have: ${message.payload.length} bytes instead of 4, ignored`);
        return;
      }
      const pieceIndex: number = message.payload.readUInt32BE(0);
      if (pieceIndex < totalPieces) peerState.pieces.add(pieceIndex);
    }
    if (message.type === PIECE_TYPE) {
      const pieceDownload: PieceDownload | undefined = peerState.pieceDownload;
      if (!pieceDownload) {
        // we are not downloading any piece
        logTorrent('piece message but no piece is being downloaded, ignored');
        return;
      }
      if (message.payload.length < 8) {
        // payload = [index: 4][begin: 4][block]
        logTorrent(`broken piece: ${message.payload.length} bytes, ignored`);
        return;
      }
      const index: number = message.payload.readUInt32BE(0);
      const begin: number = message.payload.readUInt32BE(4);
      const block: Buffer = message.payload.subarray(8);

      if (index !== pieceDownload.index) {
        // not the piece we asked for
        logTorrent(`block of piece ${index} but we download piece ${pieceDownload.index}, ignored`);
        return;
      }
      if (begin + block.length > pieceDownload.data.length) {
        // the block must fit inside the piece
        logTorrent(
          `block at ${begin} (${block.length} bytes) does not fit in piece ${index}, ignored`,
        );
        return;
      }
      // the block must have the exact size we asked for: 16384, or less only for the last block of the piece.
      // a short block would leave zeros in the piece (SHA-1 would fail later and waste the whole piece)
      const expectedLength: number = Math.min(BLOCK_SIZE, pieceDownload.data.length - begin);
      if (begin % BLOCK_SIZE !== 0 || block.length !== expectedLength) {
        logTorrent(
          `block at ${begin} of piece ${index}: ${block.length} bytes instead of ${expectedLength}, ignored`,
        );
        return;
      }
      if (pieceDownload.receivedBlocks.has(begin)) {
        // the same block again: don't count it twice
        logTorrent(`block at ${begin} of piece ${index} already received, ignored`);
        return;
      }
      block.copy(pieceDownload.data, begin); // put the block at its place inside the piece
      pieceDownload.receivedBlocks.add(begin);
      pieceDownload.receivedBytes += block.length;
    }
  });
  return rest;
}
export function createInterestedMessage(): Buffer {
  const INTERESTED_TYPE: number = 2;
  const message: Buffer = Buffer.alloc(5);
  message.writeUInt32BE(1, 0);
  message.writeUInt8(INTERESTED_TYPE, 4);
  return message;
}

export function getMessageName({ type }: { type?: number }): string {
  if (type === undefined) return 'keep-alive';
  return MESSAGE_NAMES[type] ?? `unknown (type ${type})`;
}

function getPiecesFromBitfield({
  bitfield,
  totalPieces,
}: {
  bitfield: Buffer;
  totalPieces: number;
}): Set<number> {
  const pieces: Set<number> = new Set();

  for (let pieceIndex = 0; pieceIndex < totalPieces; pieceIndex++) {
    const byteIndex: number = Math.floor(pieceIndex / 8);
    const bitIndex: number = pieceIndex % 8;
    const mask: number = 1 << (7 - bitIndex);

    if ((bitfield[byteIndex] & mask) !== 0) pieces.add(pieceIndex);
  }
  return pieces;
}

export function getPieceSize({
  torrentFile,
  pieceIndex,
}: {
  torrentFile: DecodedTorrentFile;
  pieceIndex: number;
}): number {
  const pieceLength: number = torrentFile.info['piece length'];
  const totalPieces: number = torrentFile.info.pieces.length / 20;
  const totalLength: number = torrentFile.info.files.reduce(
    (total, file) => total + file.length,
    0,
  );

  if (pieceIndex === totalPieces - 1) return totalLength - pieceLength * (totalPieces - 1);
  return pieceLength;
}

export function getFilesPositions({
  torrentFile,
}: {
  torrentFile: DecodedTorrentFile;
}): FilePosition[] {
  const filesPositions: FilePosition[] = [];
  let position: number = 0;

  for (const file of torrentFile.info.files) {
    const start: number = position;
    const end: number = start + file.length;
    filesPositions.push({ path: file.path.join('/'), length: file.length, start, end });
    position = end;
  }
  return filesPositions;
}

// which file(s) a piece belongs to, and where each part of it goes
export function getPieceParts({
  torrentFile,
  filesPositions,
  pieceIndex,
}: {
  torrentFile: DecodedTorrentFile;
  filesPositions: FilePosition[];
  pieceIndex: number;
}): PiecePart[] {
  const pieceStart: number = pieceIndex * torrentFile.info['piece length'];
  const pieceEnd: number = pieceStart + getPieceSize({ torrentFile, pieceIndex });
  const pieceParts: PiecePart[] = [];

  for (const file of filesPositions) {
    const overlapStart: number = Math.max(pieceStart, file.start);
    const overlapEnd: number = Math.min(pieceEnd, file.end);

    if (overlapStart < overlapEnd)
      // the piece and the file touch each other
      pieceParts.push({
        path: file.path,
        pieceStart: overlapStart - pieceStart,
        pieceEnd: overlapEnd - pieceStart,
        filePosition: overlapStart - file.start,
      });
  }
  return pieceParts;
}

// request = [size: 13][type: 6][index: 4 bytes][begin: 4 bytes][length: 4 bytes] → 17 bytes
export function createRequestMessage({
  index,
  begin,
  length,
}: {
  index: number;
  begin: number;
  length: number;
}): Buffer {
  const REQUEST_TYPE: number = 6;
  const REQUEST_LENGTH: number = 17;
  const message: Buffer = Buffer.alloc(REQUEST_LENGTH);

  message.writeUInt32BE(13, 0); // size = 1 (type) + 12 (payload)
  message.writeUInt8(REQUEST_TYPE, 4); // type = 6
  message.writeUInt32BE(index, 5); // which piece
  message.writeUInt32BE(begin, 9); // where the block starts inside the piece
  message.writeUInt32BE(length, 13); // how many bytes we want

  if (message.length !== REQUEST_LENGTH)
    throw new Error(`Invalid request length: ${message.length} bytes instead of ${REQUEST_LENGTH}`);
  return message;
}

// cancel = same shape as a request, but type 8: "forget the block I asked for, I don't need it anymore"
export function createCancelMessage({
  index,
  begin,
  length,
}: {
  index: number;
  begin: number;
  length: number;
}): Buffer {
  const CANCEL_TYPE: number = 8;
  const CANCEL_LENGTH: number = 17;
  const message: Buffer = Buffer.alloc(CANCEL_LENGTH);

  message.writeUInt32BE(13, 0); // size = 1 (type) + 12 (payload)
  message.writeUInt8(CANCEL_TYPE, 4); // type = 8
  message.writeUInt32BE(index, 5); // which piece
  message.writeUInt32BE(begin, 9); // where the block starts inside the piece
  message.writeUInt32BE(length, 13); // the length we asked for
  return message;
}

// expected SHA-1 of piece i: info.pieces = all the 20-byte fingerprints glued together
export function getPieceHash({
  torrentFile,
  pieceIndex,
}: {
  torrentFile: DecodedTorrentFile;
  pieceIndex: number;
}): Buffer {
  const HASH_LENGTH: number = 20;
  const totalPieces: number = torrentFile.info.pieces.length / HASH_LENGTH;

  if (pieceIndex < 0 || pieceIndex >= totalPieces)
    throw new Error(`Invalid piece index: ${pieceIndex} (the torrent has ${totalPieces} pieces)`);

  const start: number = pieceIndex * HASH_LENGTH;
  return Buffer.from(torrentFile.info.pieces.subarray(start, start + HASH_LENGTH));
}

// the next piece this peer can give us: it has it, it's not done, and no other worker is downloading it
// ⚠️ not async on purpose: the worker must mark the piece in progress right after, with no await in between
// picks the next piece for this peer, in the order the viewers need:
// 1 edges of the video → 2 wanted (pieces viewers are waiting for, ALL viewers) → 3 urgent (next pieces after the playhead)
// → 4 urgent or wanted piece stuck on a slow peer → 5 after the playhead to the end, then before it → 6 endgame
export function pickPiece({
  peerState,
  donePieces,
  piecesInProgress,
  totalPieces,
  priority,
}: {
  peerState: PeerState;
  donePieces: Set<number>;
  piecesInProgress: Map<number, Set<AbortController>>;
  totalPieces: number;
  priority: PiecePriority;
}): number | undefined {
  const isFree = (pieceIndex: number): boolean =>
    peerState.pieces.has(pieceIndex) &&
    !donePieces.has(pieceIndex) &&
    !piecesInProgress.has(pieceIndex);
  const urgentEnd: number = Math.min(priority.playhead + priority.urgentWindow, totalPieces);

  // 1: first + last pieces of the video (without the index, the player can't start)
  for (const pieceIndex of priority.edgePieces) if (isFree(pieceIndex)) return pieceIndex;

  // 2: wanted: someone is waiting for these RIGHT NOW (every viewer, not only the one at the playhead)
  for (const pieceIndex of priority.wantedPieces) if (isFree(pieceIndex)) return pieceIndex;

  // 3: urgent: the next pieces from the playhead (prefetch ahead of the last seek)
  for (let pieceIndex = priority.playhead; pieceIndex < urgentEnd; pieceIndex++)
    if (isFree(pieceIndex)) return pieceIndex;

  // 4: urgent endgame: a wanted or urgent piece stuck on ONE slow worker for too long gets a 2nd worker
  const urgentPieces: number[] = [...priority.wantedPieces];
  for (let pieceIndex = priority.playhead; pieceIndex < urgentEnd; pieceIndex++)
    urgentPieces.push(pieceIndex);
  for (const pieceIndex of urgentPieces) {
    const workers: Set<AbortController> | undefined = piecesInProgress.get(pieceIndex);
    const startedAt: number | undefined = priority.pieceStartTimes.get(pieceIndex);
    if (
      workers?.size === 1 &&
      startedAt !== undefined &&
      Date.now() - startedAt > priority.urgentStuckMs &&
      peerState.pieces.has(pieceIndex) &&
      !donePieces.has(pieceIndex)
    )
      return pieceIndex;
  }

  // 5: from the playhead to the end, then wrap around: from 0 to the playhead (only useful if the viewer seeks back)
  for (let offset = 0; offset < totalPieces; offset++) {
    const pieceIndex: number = (priority.playhead + offset) % totalPieces;
    if (isFree(pieceIndex)) return pieceIndex;
  }

  // endgame: only when NO free piece is left at all (not just on this peer)
  const freePieces: number = totalPieces - donePieces.size - piecesInProgress.size;
  if (freePieces > 0) return undefined; // free pieces exist, but this peer doesn't have them

  // help the piece in progress that has the fewest workers on it (spread the helpers)
  let bestPiece: number | undefined = undefined;
  let fewestWorkers: number = Infinity;
  for (const [pieceIndex, workers] of piecesInProgress) {
    if (
      peerState.pieces.has(pieceIndex) &&
      !donePieces.has(pieceIndex) &&
      workers.size < fewestWorkers
    ) {
      bestPiece = pieceIndex;
      fewestWorkers = workers.size;
    }
  }
  return bestPiece; // undefined = this peer has nothing left to give us
}

// every tracker url of the .torrent (announce + announce-list) we can talk to (http, https, udp), without duplicates.
// none → the fallback trackers
export function getTrackerUrls({ torrentFile }: { torrentFile: DecodedTorrentFile }): string[] {
  const SUPPORTED_PROTOCOLS: string[] = ['http:', 'https:', 'udp:'];
  const allUrls: string[] = [torrentFile.announce, ...torrentFile['announce-list'].flat()];
  const trackerUrls: string[] = [...new Set(allUrls)].filter(
    (trackerUrl: string) =>
      URL.canParse(trackerUrl) && SUPPORTED_PROTOCOLS.includes(new URL(trackerUrl).protocol),
  );

  if (trackerUrls.length === 0) {
    logTorrent('no usable tracker in the torrent: using the fallback trackers');
    return FALLBACK_TRACKER_URLS;
  }
  return trackerUrls;
}

// random number written on our UDP "postcard": the reply must carry the same one
export function createTransactionId(): number {
  return randomBytes(4).readUInt32BE(0);
}

// UDP connect = [protocol_id: 8 bytes][action: 4 bytes][transaction_id: 4 bytes] → 16 bytes
export function createConnectRequest({ transactionId }: { transactionId: number }): Buffer {
  const PROTOCOL_ID: bigint = 0x41727101980n; // magic number, always the same
  const CONNECT_ACTION: number = 0;
  const message: Buffer = Buffer.alloc(16);

  message.writeBigUInt64BE(PROTOCOL_ID, 0);
  message.writeUInt32BE(CONNECT_ACTION, 8);
  message.writeUInt32BE(transactionId, 12);
  return message;
}

// UDP announce = the ticket (connection_id) + what we want (infoHash) + who we are (myPeerId) → 98 bytes
export function createAnnounceRequest({
  connectionId,
  transactionId,
  infoHash,
  myPeerId,
  left,
  port,
}: {
  connectionId: Buffer;
  transactionId: number;
  infoHash: Buffer;
  myPeerId: string;
  left: number;
  port: number;
}): Buffer {
  const ANNOUNCE_ACTION: number = 1;
  const ANNOUNCE_LENGTH: number = 98;
  const message: Buffer = Buffer.alloc(ANNOUNCE_LENGTH); // zeros: downloaded, uploaded, event (0 = none), ip (0 = use the sender ip), key

  connectionId.copy(message, 0); // 0-7:   the ticket from the connect reply
  message.writeUInt32BE(ANNOUNCE_ACTION, 8); // 8-11:  action = 1 (announce)
  message.writeUInt32BE(transactionId, 12); // 12-15: our random number
  infoHash.copy(message, 16); // 16-35: which torrent
  Buffer.from(myPeerId).copy(message, 36); // 36-55: who we are
  message.writeBigUInt64BE(BigInt(left), 64); // 64-71: bytes still needed (56-63 downloaded and 72-79 uploaded stay 0)
  message.writeInt32BE(-1, 92); // 92-95: num_want = -1 (tracker default)
  message.writeUInt16BE(port, 96); // 96-97: our port

  if (message.length !== ANNOUNCE_LENGTH)
    throw new Error(
      `Invalid announce length: ${message.length} bytes instead of ${ANNOUNCE_LENGTH}`,
    );
  return message;
}

// the video = the biggest file of the torrent (here the .mp4, between the .srt and the poster)
export function getVideoFile({ filesPositions }: { filesPositions: FilePosition[] }): FilePosition {
  return filesPositions.reduce((biggest: FilePosition, file: FilePosition) =>
    file.length > biggest.length ? file : biggest,
  );
}

// Day 7 in reverse: byte X of the video file → which piece. The files before the video (fileStart) are counted too
export function getPieceIndexFromFilePosition({
  torrentFile,
  videoFile,
  filePosition,
}: {
  torrentFile: DecodedTorrentFile;
  videoFile: FilePosition;
  filePosition: number;
}): number {
  const position: number = Math.min(Math.max(filePosition, 0), videoFile.length - 1); // stay inside the video file
  return Math.floor((videoFile.start + position) / torrentFile.info['piece length']);
}

// the first 2 and last 2 pieces of the video: the MP4 index (moov) is at the start OR at the end
export function getVideoEdgePieces({
  torrentFile,
  videoFile,
}: {
  torrentFile: DecodedTorrentFile;
  videoFile: FilePosition;
}): number[] {
  const EDGE_COUNT: number = 2;
  const firstPiece: number = getPieceIndexFromFilePosition({
    torrentFile,
    videoFile,
    filePosition: 0,
  });
  const lastPiece: number = getPieceIndexFromFilePosition({
    torrentFile,
    videoFile,
    filePosition: videoFile.length - 1,
  });
  const edgePieces: Set<number> = new Set(); // Set: a small video can have the same piece at the start and the end

  for (let offset = 0; offset < EDGE_COUNT; offset++) {
    edgePieces.add(Math.min(firstPiece + offset, lastPiece));
    edgePieces.add(Math.max(lastPiece - EDGE_COUNT + 1 + offset, firstPiece));
  }
  return [...edgePieces].sort((a: number, b: number) => a - b);
}

// the subtitles file of the torrent (.srt), if there is one
export function getSubtitleFile({
  filesPositions,
}: {
  filesPositions: FilePosition[];
}): FilePosition | undefined {
  const srtFiles: FilePosition[] = filesPositions.filter((file: FilePosition) =>
    file.path.toLowerCase().endsWith('.srt'),
  );
  // several languages (Sintel has 10): English first, else the first one
  return (
    srtFiles.find((file: FilePosition) => file.path.toLowerCase().endsWith('.en.srt')) ??
    srtFiles[0]
  );
}

// browsers don't read .srt, only .vtt. Almost the same format:
// 1) "WEBVTT" + an empty line at the top   2) in the times, "," → "."  (00:00:02,000 → 00:00:02.000)
export function convertSrtToVtt({ srt }: { srt: string }): string {
  const cleanSrt: string = srt
    .replace(/^\uFEFF/, '') // remove the invisible BOM some .srt files start with
    .replace(/\r\n/g, '\n'); // Windows line ends → normal line ends
  const vttTimes: string = cleanSrt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  return `WEBVTT\n\n${vttTimes}`;
}

// every torrent engine line starts with [torrent], so it stands out from the other server logs
export function logTorrent(message: string): void {
  console.log(`[torrent] ${message}`);
}
