import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { Request, Response } from 'express';
import { chunkBytes } from '../constants';
import {
  getVideoContentType,
  isBrowserPlayable,
  streamConvertedVideo,
} from '../services/torrent/convert';
import { getOrCreateEngine } from '../services/torrent/manager';
import { markMovieWatchedInDb, markWatchedByUserInDb } from '../services/torrent/movieDb';
import type { Engine } from '../services/torrent/engine';

type ByteRange = {
  start: number;
  end: number;
};

export async function streamMovie(req: Request, res: Response) {
  const movieId = String(req.params.movieId);
  const engine: Engine | null = await getEngine({ movieId, res });
  if (!engine) return;

  markMovieWatchedInDb({ movieId });
  if (req.session.userId) markWatchedByUserInDb({ userId: req.session.userId, movieId });
  const { path: videoPath, length: videoLength } = engine.videoFile;

  if (!isBrowserPlayable({ videoPath })) {
    res.status(200).set({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none' });
    const input: Readable = Readable.from(
      readVideoChunks({ engine, start: 0, end: videoLength - 1 }),
    );
    await streamConvertedVideo({ input, output: res }).catch(() => res.destroy());
    return;
  }

  const rangeHeader: string | undefined = req.headers.range;
  const range: ByteRange | null = rangeHeader
    ? parseRange({ rangeHeader, videoLength })
    : { start: 0, end: videoLength - 1 };
  if (!range) return res.status(416).set('Content-Range', `bytes */${videoLength}`).end();

  res.set({
    'Content-Type': getVideoContentType({ videoPath }),
    'Content-Length': String(range.end - range.start + 1),
    'Accept-Ranges': 'bytes',
  });
  if (rangeHeader)
    res.status(206).set('Content-Range', `bytes ${range.start}-${range.end}/${videoLength}`);

  const chunks: Readable = Readable.from(readVideoChunks({ engine, ...range }));
  await pipeline(chunks, res).catch(() => {});
}

async function getEngine({
  movieId,
  res,
}: {
  movieId: string;
  res: Response;
}): Promise<Engine | null> {
  try {
    const engine: Engine | null = await getOrCreateEngine({ movieId });
    if (!engine) res.status(404).json({ message: 'movieNotFound' });
    return engine;
  } catch (error) {
    console.log(
      `[torrent] ${movieId}: can't start (${error instanceof Error ? error.message : error})`,
    );
    res.status(503).json({ message: 'movieUnavailable' });
    return null;
  }
}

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
    start = Math.max(videoLength - Number(match[2]), 0);
    end = lastByte;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? lastByte : Math.min(Number(match[2]), lastByte);
  }

  if (start > lastByte || start > end) return null;
  return { start, end };
}

async function* readVideoChunks({
  engine,
  start,
  end,
}: {
  engine: Engine;
  start: number;
  end: number;
}): AsyncGenerator<Buffer> {
  for (let chunkStart = start; chunkStart <= end; chunkStart += chunkBytes) {
    const chunkEnd: number = Math.min(chunkStart + chunkBytes - 1, end);
    await engine.waitForRange({ start: chunkStart, end: chunkEnd });
    yield await engine.readVideo({ start: chunkStart, end: chunkEnd });
  }
}
