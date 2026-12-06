import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { Request, Response } from 'express';
import { getSubtitles, isSubtitleLanguage } from '../services/subtitles';
import {
  getVideoContentType,
  isBrowserPlayable,
  probeVideoCodecs,
  streamConvertedVideo,
} from '../services/torrent/convert';
import { getOrCreateEngine } from '../services/torrent/manager';
import { markMovieWatched, markWatchedByUser } from '../services/torrent/movieRecord';
import { logTorrent } from '../services/torrent/utils';
import type { SubtitleLanguage } from '../services/subtitles';
import type { VideoCodecs } from '../services/torrent/convert';
import type { DownloadEngine } from '../services/torrent/engine';

type ByteRange = {
  start: number; // first byte to send
  end: number; // last byte to send (included, like HTTP)
};

const CHUNK_BYTES: number = 1024 * 1024; // send the video 1 MB at a time, never the whole file at once
const PROBE_BYTES: number = 5 * 1024 * 1024; // ffprobe reads the codecs from the first 5 MB of the video

// GET /stream/:movieId
// - no Range     → 200 + the whole video
// - a good Range → 206 + only those bytes
// - a bad Range  → 416
// HEAD (Express answers it with this GET handler) = the same headers, but no video bytes
export const streamMovie = async (req: Request, res: Response) => {
  const movieId = String(req.params.movieId);
  const engine: DownloadEngine | null = await getEngine({ movieId, res });
  if (!engine) return;

  const rangeHeader: string | undefined = req.headers.range;
  const isHead: boolean = req.method === 'HEAD';
  const userId: string | undefined = req.session.userId; // logged in → remember that THIS user watched it
  if (!isHead) {
    markMovieWatched({ movieId }); // no await: the video never waits for MongoDB
    if (userId) markWatchedByUser({ userId, movieId });
  }
  const videoLength: number = engine.videoFile.length;
  const videoPath: string = engine.videoFile.path;
  logTorrent(`${req.method} /stream/${movieId}${rangeHeader ? ` ${rangeHeader}` : ''}`);

  // .mkv, .avi...: the browser can't play it as is → converted to mp4 on the fly (no Range: the size is unknown)
  if (!isBrowserPlayable({ videoPath })) return streamConverted({ engine, res, isHead });

  const contentType: string = getVideoContentType({ videoPath });
  if (!rangeHeader) {
    res.status(200).set({
      'Content-Type': contentType,
      'Content-Length': String(videoLength),
      'Accept-Ranges': 'bytes', // "you can ask me for parts": this makes seeking possible
    });
    if (isHead) return res.end();
    return streamVideo({ engine, res, start: 0, end: videoLength - 1 });
  }

  const range: ByteRange | null = parseRange({ rangeHeader, videoLength });
  if (!range) {
    return res.status(416).set('Content-Range', `bytes */${videoLength}`).end();
  }

  res.status(206).set({
    'Content-Type': contentType,
    'Content-Length': String(range.end - range.start + 1), // +1: the end byte is included
    'Content-Range': `bytes ${range.start}-${range.end}/${videoLength}`,
    'Accept-Ranges': 'bytes',
  });
  if (isHead) return res.end();
  return streamVideo({ engine, res, start: range.start, end: range.end });
};

// GET /stream/:movieId/subtitles?languages=en,fr → ["en"]: the asked languages that really have subtitles.
// They are downloaded (and cached) here, so the <track> tags that follow read them from disk
export const getSubtitleLanguages = async (req: Request, res: Response) => {
  const movieId = String(req.params.movieId);
  const askedLanguages: SubtitleLanguage[] = String(req.query.languages ?? '')
    .split(',')
    .filter(isSubtitleLanguage);

  const availableLanguages: SubtitleLanguage[] = [];
  for (const language of new Set(askedLanguages)) {
    if (await getSubtitles({ movieId, language })) availableLanguages.push(language);
  }
  return res.status(200).json(availableLanguages);
};

// GET /stream/:movieId/subtitles/:language.vtt → the .vtt (the only subtitle format browsers read)
export const streamSubtitles = async (req: Request, res: Response) => {
  const movieId = String(req.params.movieId);
  const language = String(req.params.language);
  if (!isSubtitleLanguage(language)) return res.status(404).json({ message: 'subtitlesNotFound' });

  const vtt: string | null = await getSubtitles({ movieId, language });
  if (vtt === null) return res.status(404).json({ message: 'subtitlesNotFound' });
  return res.status(200).type('text/vtt; charset=utf-8').send(vtt);
};

// the movie's engine, or null after sending the error:
// 404 = unknown movie, 503 = known but can't start now (API / .torrent website down, wrong hash, unsafe torrent, no peer)
async function getEngine({
  movieId,
  res,
}: {
  movieId: string;
  res: Response;
}): Promise<DownloadEngine | null> {
  try {
    const engine: DownloadEngine | null = await getOrCreateEngine({ movieId });
    if (!engine) res.status(404).json({ message: 'movieNotFound' }); // null = the movie doesn't exist
    return engine;
  } catch {
    res.status(503).json({ message: 'movieUnavailable' }); // broken: the reason is in the [torrent] logs
    return null;
  }
}

// the whole video through ffmpeg, as a fragmented mp4. 200, no Content-Length, no seeking (Accept-Ranges: none)
async function streamConverted({
  engine,
  res,
  isHead,
}: {
  engine: DownloadEngine;
  res: Response;
  isHead: boolean;
}): Promise<void> {
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none' };
  if (isHead) {
    res.status(200).set(headers).end();
    return;
  }

  // the viewer's stop button: stops waiting for pieces AND kills ffmpeg when the browser leaves
  const controller: AbortController = new AbortController();
  res.on('close', () => controller.abort());
  const { signal } = controller;
  const videoLength: number = engine.videoFile.length;

  // 1: which codecs? (h264 + aac are only copied: fast. Anything else is re-encoded: slow)
  const probeEnd: number = Math.min(PROBE_BYTES, videoLength) - 1;
  const codecs: VideoCodecs | null = await engine
    .waitForRange({ start: 0, end: probeEnd, signal })
    .then(() => engine.readVideo({ start: 0, end: probeEnd }))
    .then((head: Buffer) => probeVideoCodecs({ head }))
    .catch((error: Error) => {
      logTorrent(`ffprobe failed (${error.message})`);
      return null;
    });
  if (!codecs || signal.aborted) {
    if (!res.headersSent && !signal.aborted) res.status(503).json({ message: 'movieUnavailable' });
    return;
  }

  // 2: convert while it downloads
  res.status(200).set(headers);
  const chunks: Readable = Readable.from(
    readVideoChunks({ engine, start: 0, end: videoLength - 1, signal }),
    { highWaterMark: 2 },
  );
  await streamConvertedVideo({ input: chunks, output: res, codecs, signal }).catch(
    (error: Error) => {
      logTorrent(`conversion stopped (${error.message})`);
      res.destroy(); // the headers are already sent: cut the connection, the player shows an error
    },
  );
}

// "bytes=START-END" → {start, end}. Also "bytes=START-" (to the end) and "bytes=-N" (the last N bytes).
// null = invalid: the server answers 416
function parseRange({
  rangeHeader,
  videoLength,
}: {
  rangeHeader: string;
  videoLength: number;
}): ByteRange | null {
  const match: RegExpMatchArray | null = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (match[1] === '' && match[2] === '')) return null;

  const lastByte: number = videoLength - 1;
  let start: number;
  let end: number;
  if (match[1] === '') {
    // "bytes=-500": the last 500 bytes
    start = Math.max(videoLength - Number(match[2]), 0);
    end = lastByte;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? lastByte : Math.min(Number(match[2]), lastByte);
  }

  if (start > lastByte || start > end) return null;
  return { start, end };
}

// sends bytes start → end (included). pipeline: no faster than the browser reads (backpressure),
// and it stops when the browser leaves (seek, tab closed)
async function streamVideo({
  engine,
  res,
  start,
  end,
}: {
  engine: DownloadEngine;
  res: Response;
  start: number;
  end: number;
}): Promise<void> {
  // the viewer's "stop button": pressed when the browser closes this connection,
  // so the engine forgets the pieces this request was waiting for
  const controller: AbortController = new AbortController();
  res.on('close', () => controller.abort());

  // highWaterMark 2: at most 2 chunks (2 MB) ready ahead per viewer
  const chunks: Readable = Readable.from(
    readVideoChunks({ engine, start, end, signal: controller.signal }),
    { highWaterMark: 2 },
  );
  await pipeline(chunks, res).catch((error: Error) => {
    logTorrent(`stream ${start}-${end} stopped (${error.message})`);
  });
}

// 1 MB at a time: wait until the chunk is on disk, read it, hand it over, next chunk
async function* readVideoChunks({
  engine,
  start,
  end,
  signal,
}: {
  engine: DownloadEngine;
  start: number;
  end: number;
  signal: AbortSignal;
}): AsyncGenerator<Buffer> {
  for (let chunkStart = start; chunkStart <= end; chunkStart += CHUNK_BYTES) {
    const chunkEnd: number = Math.min(chunkStart + CHUNK_BYTES - 1, end);
    await engine.waitForRange({ start: chunkStart, end: chunkEnd, signal });
    yield await engine.readVideo({ start: chunkStart, end: chunkEnd });
  }
}
