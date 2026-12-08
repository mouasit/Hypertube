import { randomBytes } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { ourPort, trackerTimeoutMs, udpActions, udpProtocolId } from '../../constants';
import { HttpTrackerSchema } from '../../schemas/Torrent.schema';
import { loadBencode } from './bencode';
import type { TorrentFile } from './torrentFile';
import type { Socket } from 'node:dgram';

export type Peer = {
  ip: string;
  port: number;
};

export async function getPeers({
  torrentFile,
  myPeerId,
}: {
  torrentFile: TorrentFile;
  myPeerId: string;
}): Promise<Peer[]> {
  const results = await Promise.allSettled(
    torrentFile.trackerUrls.map((trackerUrl) => askTracker({ trackerUrl, torrentFile, myPeerId })),
  );

  const peers: Map<string, Peer> = new Map();
  for (const result of results)
    if (result.status === 'fulfilled')
      for (const peer of result.value) peers.set(`${peer.ip}:${peer.port}`, peer);

  console.log(`[torrent] ${peers.size} peers from ${torrentFile.trackerUrls.length} trackers`);
  return [...peers.values()];
}

function askTracker({
  trackerUrl,
  torrentFile,
  myPeerId,
}: {
  trackerUrl: string;
  torrentFile: TorrentFile;
  myPeerId: string;
}): Promise<Peer[]> {
  if (trackerUrl.startsWith('udp://')) return askUdpTracker({ trackerUrl, torrentFile, myPeerId });
  if (trackerUrl.startsWith('http://') || trackerUrl.startsWith('https://'))
    return askHttpTracker({ trackerUrl, torrentFile, myPeerId });
  return Promise.resolve([]);
}

async function askHttpTracker({
  trackerUrl,
  torrentFile,
  myPeerId,
}: {
  trackerUrl: string;
  torrentFile: TorrentFile;
  myPeerId: string;
}): Promise<Peer[]> {
  const infoHash: string = [...torrentFile.infoHash]
    .map((byte) => '%' + byte.toString(16).padStart(2, '0'))
    .join('');
  const params = new URLSearchParams({
    peer_id: myPeerId,
    port: String(ourPort),
    uploaded: '0',
    downloaded: '0',
    left: String(torrentFile.totalLength),
    compact: '1',
  });
  const response: Response = await fetch(`${trackerUrl}?info_hash=${infoHash}&${params}`, {
    signal: AbortSignal.timeout(trackerTimeoutMs),
  });

  const bencode = await loadBencode();
  const answer = HttpTrackerSchema.parse(bencode.decode(Buffer.from(await response.arrayBuffer())));
  return readPeers({ bytes: Buffer.from(answer.peers) });
}

async function askUdpTracker({
  trackerUrl,
  torrentFile,
  myPeerId,
}: {
  trackerUrl: string;
  torrentFile: TorrentFile;
  myPeerId: string;
}): Promise<Peer[]> {
  const { hostname, port } = new URL(trackerUrl);
  const socket: Socket = createSocket('udp4');
  try {
    const connectMessage: Buffer = Buffer.alloc(16);
    connectMessage.writeBigUInt64BE(udpProtocolId, 0);
    connectMessage.writeUInt32BE(udpActions.connect, 8);
    randomBytes(4).copy(connectMessage, 12);
    const connectReply: Buffer = await sendUdpMessage({
      socket,
      message: connectMessage,
      hostname,
      port: Number(port),
    });

    const announceMessage: Buffer = Buffer.alloc(98);
    connectReply.copy(announceMessage, 0, 8, 16);
    announceMessage.writeUInt32BE(udpActions.announce, 8);
    randomBytes(4).copy(announceMessage, 12);
    torrentFile.infoHash.copy(announceMessage, 16);
    Buffer.from(myPeerId).copy(announceMessage, 36);
    announceMessage.writeBigUInt64BE(BigInt(torrentFile.totalLength), 64);
    announceMessage.writeInt32BE(-1, 92);
    announceMessage.writeUInt16BE(ourPort, 96);
    const announceReply: Buffer = await sendUdpMessage({
      socket,
      message: announceMessage,
      hostname,
      port: Number(port),
    });

    return readPeers({ bytes: announceReply.subarray(20) });
  } finally {
    socket.close();
  }
}

function sendUdpMessage({
  socket,
  message,
  hostname,
  port,
}: {
  socket: Socket;
  message: Buffer;
  hostname: string;
  port: number;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const timer: NodeJS.Timeout = setTimeout(() => reject(new Error('no reply')), trackerTimeoutMs);
    socket.removeAllListeners('message');
    socket.on('message', (reply: Buffer) => {
      if (reply.length < 16 || !reply.subarray(4, 8).equals(message.subarray(12, 16))) return;
      clearTimeout(timer);
      if (reply.readUInt32BE(0) !== message.readUInt32BE(8)) reject(new Error('tracker error'));
      else resolve(reply);
    });
    socket.once('error', (error: Error) => {
      clearTimeout(timer);
      reject(error);
    });
    socket.send(message, port, hostname);
  });
}

function readPeers({ bytes }: { bytes: Buffer }): Peer[] {
  const peers: Peer[] = [];
  for (let offset = 0; offset + 6 <= bytes.length; offset += 6)
    peers.push({
      ip: [...bytes.subarray(offset, offset + 4)].join('.'),
      port: bytes.readUInt16BE(offset + 4),
    });
  return peers;
}
