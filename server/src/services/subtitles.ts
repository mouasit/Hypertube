import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import z from 'zod';
import { env } from '../config/env';
import { isImdbCode } from './torrent/movieTorrent';
import { convertSrtToVtt } from './torrent/utils';

export type SubtitleLanguage = (typeof SUBTITLE_LANGUAGES)[number];

// the languages of the site (en, fr, es): the only subtitles we ever look for
export const SUBTITLE_LANGUAGES = ['en', 'fr', 'es'] as const;

const OPENSUBTITLES_URL: string = 'https://api.opensubtitles.com/api/v1';
const API_TIMEOUT_MS: number = 10_000;

const SearchSchema = z.object({
  data: z.array(
    z.object({ attributes: z.object({ files: z.array(z.object({ file_id: z.number() })) }) }),
  ),
});
const DownloadSchema = z.object({ link: z.url() });

export function isSubtitleLanguage(language: string): language is SubtitleLanguage {
  return SUBTITLE_LANGUAGES.some((subtitleLanguage) => subtitleLanguage === language);
}

// the .vtt of this movie in this language, or null if none exists.
// first time: OpenSubtitles → saved on disk. Next times: read from disk (the free API has a daily download limit)
export async function getSubtitles({
  movieId,
  language,
}: {
  movieId: string;
  language: SubtitleLanguage;
}): Promise<string | null> {
  if (!isImdbCode({ movieId })) return null; // also keeps the file name safe: only tt + digits
  const cachePath: string = join(env.DOWNLOADS_PATH, `${movieId}.${language}.vtt`);

  const cachedVtt: string | null = await readFile(cachePath, 'utf8').catch(() => null);
  if (cachedVtt !== null) return cachedVtt;

  try {
    const srt: string | null = await downloadSrt({ movieId, language });
    if (srt === null) return null;
    const vtt: string = convertSrtToVtt({ srt });
    await writeFile(cachePath, vtt);
    logSubtitles(`${movieId}: ${language} downloaded`);
    return vtt;
  } catch (error) {
    // the API is down or the key is wrong: the movie still plays, just without these subtitles
    logSubtitles(
      `${movieId}: ${language} failed (${error instanceof Error ? error.message : String(error)})`,
    );
    return null;
  }
}

// search by IMDb code + language → first result → ask for its download link → the .srt text
async function downloadSrt({
  movieId,
  language,
}: {
  movieId: string;
  language: SubtitleLanguage;
}): Promise<string | null> {
  if (!env.OPENSUBTITLES_API_KEY) throw new Error('no OPENSUBTITLES_API_KEY in .env');

  // the API wants the IMDb number without "tt", and its parameters in alphabetical order
  const searchParams = new URLSearchParams({
    imdb_id: String(Number(movieId.slice(2))),
    languages: language,
    order_by: 'download_count',
  });
  const searchResponse: Response = await fetch(`${OPENSUBTITLES_URL}/subtitles?${searchParams}`, {
    headers: getApiHeaders(),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!searchResponse.ok) throw new Error(`search: HTTP ${searchResponse.status}`);
  const parsedSearch = SearchSchema.safeParse(await searchResponse.json());
  if (!parsedSearch.success) throw new Error('search: unexpected answer');

  const fileId: number | undefined = parsedSearch.data.data[0]?.attributes.files[0]?.file_id;
  if (fileId === undefined) return null; // no subtitles in this language

  const downloadResponse: Response = await fetch(`${OPENSUBTITLES_URL}/download`, {
    method: 'POST',
    headers: { ...getApiHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId }),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!downloadResponse.ok) throw new Error(`download: HTTP ${downloadResponse.status}`);
  const parsedDownload = DownloadSchema.safeParse(await downloadResponse.json());
  if (!parsedDownload.success) throw new Error('download: unexpected answer');

  const srtResponse: Response = await fetch(parsedDownload.data.link, {
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!srtResponse.ok) throw new Error(`file: HTTP ${srtResponse.status}`);
  return srtResponse.text();
}

// OpenSubtitles refuses requests without an app name (User-Agent)
function getApiHeaders(): Record<string, string> {
  return {
    'Api-Key': env.OPENSUBTITLES_API_KEY,
    'User-Agent': 'Hypertube v1.0',
    Accept: 'application/json',
  };
}

function logSubtitles(message: string): void {
  console.log(`[subtitles] ${message}`);
}
