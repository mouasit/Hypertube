import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '../config/env';
import { openSubtitlesUrl, subtitlesTimeoutMs } from '../constants';
import { SubtitlesDownloadSchema, SubtitlesSearchSchema } from '../schemas/Subtitles.schema';
import { isImdbCode } from './torrent/torrentFile';
import type { LanguageCode } from '../../../common/types/Languages.types';

export async function getSubtitles({
  movieId,
  language,
}: {
  movieId: string;
  language: LanguageCode;
}): Promise<string | null> {
  if (!isImdbCode({ movieId })) return null;
  const subtitlesFolder: string = join(env.DOWNLOADS_PATH, movieId, 'subtitles');
  const cachePath: string = join(subtitlesFolder, `${language}.vtt`);

  const cachedVtt: string | null = await readFile(cachePath, 'utf8').catch(() => null);
  if (cachedVtt !== null) return cachedVtt;

  try {
    const srt: string | null = await downloadSrt({ movieId, language });
    if (srt === null) return null;
    const vtt: string = convertSrtToVtt({ srt });
    await mkdir(subtitlesFolder, { recursive: true });
    await writeFile(cachePath, vtt);
    logSubtitles(`${movieId}: ${language} downloaded`);
    return vtt;
  } catch (error) {
    logSubtitles(
      `${movieId}: ${language} failed (${error instanceof Error ? error.message : String(error)})`,
    );
    return null;
  }
}

async function downloadSrt({
  movieId,
  language,
}: {
  movieId: string;
  language: LanguageCode;
}): Promise<string | null> {
  if (!env.OPENSUBTITLES_API_KEY) throw new Error('no OPENSUBTITLES_API_KEY in .env');

  const searchParams = new URLSearchParams({
    imdb_id: String(Number(movieId.slice(2))),
    languages: language,
    order_by: 'download_count',
  });
  const searchResponse: Response = await fetch(`${openSubtitlesUrl}/subtitles?${searchParams}`, {
    headers: getApiHeaders(),
    signal: AbortSignal.timeout(subtitlesTimeoutMs),
  });
  if (!searchResponse.ok) throw new Error(`search: HTTP ${searchResponse.status}`);
  const parsedSearch = SubtitlesSearchSchema.safeParse(await searchResponse.json());
  if (!parsedSearch.success) throw new Error('search: unexpected answer');

  const fileId: number | undefined = parsedSearch.data.data[0]?.attributes.files[0]?.file_id;
  if (fileId === undefined) return null;

  const downloadResponse: Response = await fetch(`${openSubtitlesUrl}/download`, {
    method: 'POST',
    headers: { ...getApiHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId }),
    signal: AbortSignal.timeout(subtitlesTimeoutMs),
  });
  if (!downloadResponse.ok) throw new Error(`download: HTTP ${downloadResponse.status}`);
  const parsedDownload = SubtitlesDownloadSchema.safeParse(await downloadResponse.json());
  if (!parsedDownload.success) throw new Error('download: unexpected answer');

  const srtResponse: Response = await fetch(parsedDownload.data.link, {
    signal: AbortSignal.timeout(subtitlesTimeoutMs),
  });
  if (!srtResponse.ok) throw new Error(`file: HTTP ${srtResponse.status}`);
  return srtResponse.text();
}

function getApiHeaders(): Record<string, string> {
  return {
    'Api-Key': env.OPENSUBTITLES_API_KEY,
    'User-Agent': 'Hypertube v1.0',
    Accept: 'application/json',
  };
}

function convertSrtToVtt({ srt }: { srt: string }): string {
  const cleanSrt: string = srt.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  return `WEBVTT\n\n${cleanSrt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')}`;
}

function logSubtitles(message: string): void {
  console.log(`[subtitles] ${message}`);
}
