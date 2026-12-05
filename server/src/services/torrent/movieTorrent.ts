import z from 'zod';
import { logTorrent } from './utils';

export type MovieTorrent = {
  torrentUrl: string; // where to download the .torrent
  hash: string; // its info hash: the reference to check the .torrent with
};

const MOVIE_DETAILS_URL: string = 'https://movies-api.accel.li/api/v2/movie_details.json';
const API_TIMEOUT_MS: number = 10_000;
const IMDB_CODE_PATTERN: RegExp = /^tt\d{7,10}$/; // real movies are known by their IMDb code (the movie list's imdbCode)

const MovieDetailsSchema = z.object({
  data: z.object({
    movie: z.object({
      imdb_code: z.string(),
      torrents: z.array(z.object({ url: z.string(), hash: z.string() })).nullish(),
    }),
  }),
});

// movie id (IMDb code) → { torrentUrl, hash }, from the movie API.
// null = the movie doesn't exist (or has no torrent). throws = something is broken (API down...)
// movie ids are IMDb codes: anything else is unknown (and never used as a folder name)
export function isImdbCode({ movieId }: { movieId: string }): boolean {
  return IMDB_CODE_PATTERN.test(movieId);
}

export async function getMovieTorrent({
  movieId,
}: {
  movieId: string;
}): Promise<MovieTorrent | null> {
  if (!isImdbCode({ movieId })) return null; // not an IMDb code: don't even ask the API
  return getMovieTorrentFromApi({ movieId });
}

// asks the movie API, by IMDb code, and takes its first torrent
async function getMovieTorrentFromApi({
  movieId,
}: {
  movieId: string;
}): Promise<MovieTorrent | null> {
  const searchParams = new URLSearchParams({ imdb_id: movieId });
  const response: Response = await fetch(`${MOVIE_DETAILS_URL}?${searchParams}`, {
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`movie API: HTTP ${response.status}`);

  // an unknown IMDb code gives an EMPTY answer (200, no JSON)
  const body: string = await response.text();
  if (body.trim() === '') return null;

  const parsedDetails = MovieDetailsSchema.safeParse(JSON.parse(body));
  if (!parsedDetails.success) throw new Error('movie API: unexpected answer');
  const { movie } = parsedDetails.data.data;
  // some unknown ids give a fake empty movie (imdb_code "tt"): must be the movie we asked for
  if (movie.imdb_code !== movieId || !movie.torrents?.length) return null;

  const torrent = movie.torrents[0];
  logTorrent(`${movieId}: movie API → hash ${torrent.hash}`);
  return { torrentUrl: torrent.url, hash: torrent.hash };
}
