import z from 'zod';
import { logTorrent } from './utils';

export type MovieTorrent = {
  torrentUrl: string; // where to download the .torrent
  hash: string; // its info hash: the reference to check the .torrent with
};

// legal test movies (CC-BY, Blender Foundation): use these to test, never real movies
const TEST_MOVIES: Map<string, MovieTorrent> = new Map([
  [
    'big-buck-bunny',
    {
      torrentUrl: 'https://webtorrent.io/torrents/big-buck-bunny.torrent',
      hash: 'dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c',
    },
  ],
  [
    'sintel',
    {
      torrentUrl: 'https://webtorrent.io/torrents/sintel.torrent',
      hash: '08ada5a7a6183aae1e09d831df6748d566095a10',
    },
  ],
]);

const MOVIE_DETAILS_URL: string = 'https://movies-api.accel.li/api/v2/movie_details.json';
const API_TIMEOUT_MS: number = 10_000;
const IMDB_CODE_PATTERN: RegExp = /^tt\d{7,10}$/; // real movies are known by their IMDb code (the movie list's imdbCode)
const QUALITY_ORDER: string[] = ['1080p', '720p']; // the first one the movie has, else its first torrent

const MovieDetailsSchema = z.object({
  data: z.object({
    movie: z.object({
      imdb_code: z.string(),
      torrents: z
        .array(z.object({ url: z.string(), hash: z.string(), quality: z.string() }))
        .nullish(),
    }),
  }),
});

// movie id → { torrentUrl, hash }: a test movie, or a real one from the movie API.
// null = the movie doesn't exist (or has no torrent). throws = something is broken (API down...)
export async function getMovieTorrent({
  movieId,
}: {
  movieId: string;
}): Promise<MovieTorrent | null> {
  const testMovie: MovieTorrent | undefined = TEST_MOVIES.get(movieId);
  if (testMovie) {
    logTorrent(`${movieId}: test movie → ${testMovie.torrentUrl}`);
    return testMovie;
  }
  if (!IMDB_CODE_PATTERN.test(movieId)) return null; // not an IMDb code: don't even ask the API
  return getMovieTorrentFromApi({ movieId });
}

// asks the movie API again, by IMDb code, and picks one torrent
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

  const torrents = movie.torrents;
  const torrent =
    QUALITY_ORDER.map((quality: string) => torrents.find((t) => t.quality === quality)).find(
      Boolean,
    ) ?? torrents[0];
  logTorrent(`${movieId}: movie API → ${torrent.quality}, hash ${torrent.hash}`);
  return { torrentUrl: torrent.url, hash: torrent.hash };
}
