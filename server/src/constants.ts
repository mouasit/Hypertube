import { randomBytes } from 'node:crypto';
import path from 'node:path';

export const sessionCookieName: string = 'hypertube.sid';
export const sessionsCollection: string = 'sessions';
export const sessionMaxAgeMs: number = 7 * 24 * 60 * 60 * 1000;

export const verifyEmailLifetimeMs: number = 24 * 60 * 60 * 1000;
export const resetPasswordLifetimeMs: number = 30 * 60 * 1000;
export const changeEmailLifetimeMs: number = 24 * 60 * 60 * 1000;
export const authTokenTypes = ['verifyEmail', 'resetPassword', 'changeEmail', 'apiAccess'] as const;

export const uploadsDir: string = path.resolve(__dirname, '../uploads');
export const uploadsUrlPrefix: string = '/uploads';

export const ytsApiUrl: string = 'https://movies-api.accel.li/api/v2/list_movies.json';
export const tmdbApiUrl: string = 'https://api.themoviedb.org/3';
export const tmdbImageUrl: string = 'https://image.tmdb.org/t/p/w500';
export const tmdbBackdropUrl: string = 'https://image.tmdb.org/t/p/w1280';

export const movieStatuses = ['downloading', 'complete'] as const;
export const dayMs: number = 24 * 60 * 60 * 1000;
export const cleanupEveryMs: number = dayMs;

export const openSubtitlesUrl: string = 'https://api.opensubtitles.com/api/v1';
export const subtitlesTimeoutMs: number = 10_000;

export const chunkBytes: number = 1024 * 1024;

export const browserPlayableExtensions: string[] = ['.mp4', '.m4v', '.webm'];

export const ffmpegArgs: string[] = [
  ['-loglevel', 'error'],
  ['-i', 'pipe:0'],
  ['-map', '0:v:0', '-map', '0:a:0?'],
  ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p'],
  ['-c:a', 'aac', '-ac', '2'],
  ['-movflags', 'frag_keyframe+empty_moov+default_base_moof'],
  ['-f', 'mp4', 'pipe:1'],
].flat();

export const movieDetailsApiUrl: string = 'https://movies-api.accel.li/api/v2/movie_details.json';
export const fetchTimeoutMs: number = 10_000;
export const imdbCodePattern: RegExp = /^tt\d{7,10}$/;
export const videoExtensions: string[] = ['.mp4', '.m4v', '.mkv', '.webm', '.avi', '.mov'];

export const trackerTimeoutMs: number = 5000;
export const ourPort: number = 6881;
export const udpProtocolId: bigint = 0x41727101980n;
export const udpActions = { connect: 0, announce: 1 } as const;

export const ourPeerId: string = `-HT0001-${randomBytes(6).toString('hex')}`;
export const maxPeers: number = 5;
export const logEveryPieces: number = 50;
export const handshakeLength: number = 68;
export const blockSize: number = 16384;
export const maxRequests: number = 5;
export const connectTimeoutMs: number = 5000;
export const unchokeTimeoutMs: number = 15000;
export const pieceTimeoutMs: number = 30000;

export const messageTypes = {
  choke: 0,
  unchoke: 1,
  interested: 2,
  have: 4,
  bitfield: 5,
  request: 6,
  piece: 7,
} as const;
