import z from 'zod';
import { ApiErrorSchema, MovieSchema } from '../../../common/schema/Movie.schema';
import { CriteriaParamsToDb } from '../../../common/types/Criteria.types';
import { Movie } from '../../../common/types/Movie.types';

const serverHost: string = 'http://localhost:3000';

// the <video> and <track> tags fetch these urls themselves (with Range requests), so they are urls, not fetch calls
export function getStreamUrl({ movieId }: { movieId: string }): string {
  return `${serverHost}/stream/${encodeURIComponent(movieId)}`;
}

export function getSubtitlesUrl({
  movieId,
  language,
}: {
  movieId: string;
  language: string;
}): string {
  return `${getStreamUrl({ movieId })}/subtitles/${language}.vtt`;
}

// the asked languages that really have subtitles for this movie (e.g. ["en", "fr"] → ["en"])
export async function getSubtitleLanguages({
  movieId,
  languages,
  signal,
}: {
  movieId: string;
  languages: string[];
  signal: AbortSignal;
}): Promise<string[]> {
  const searchParams = new URLSearchParams({ languages: languages.join(',') });
  const response = await fetch(`${getStreamUrl({ movieId })}/subtitles?${searchParams}`, {
    credentials: 'include',
    signal,
  });
  const { data: subtitleLanguages, error } = z.array(z.string()).safeParse(await response.json());
  if (error) throw error;
  return subtitleLanguages;
}

export async function getPopularMovie(): Promise<Movie> {
  const response = await fetch(`${serverHost}/movies/popular`, { credentials: 'include' });
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedPopularMovie, error } = MovieSchema.safeParse(responseJson);
  if (error) throw error;
  return parsedPopularMovie;
}

export async function getNewReleasesMovies(): Promise<Movie[]> {
  const response = await fetch(`${serverHost}/movies/newReleases`, { credentials: 'include' });
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedNewReleasesMovies, error } = z.array(MovieSchema).safeParse(responseJson);
  if (error) throw error;
  return parsedNewReleasesMovies;
}

export async function getAllMovies({
  pageNumber,
  criteria,
  signal,
}: {
  pageNumber: number;
  criteria: CriteriaParamsToDb;
  signal: AbortSignal;
}): Promise<Movie[]> {
  const searchParams = new URLSearchParams({
    page: String(pageNumber),
    sort: criteria.sort,
    category: criteria.category,
    year: criteria.year,
    rating: criteria.rating,
  });
  if (criteria.searchedMovieName) searchParams.set('searchedMovieName', criteria.searchedMovieName);
  const response = await fetch(`${serverHost}/movies/all?${searchParams}`, {
    credentials: 'include', // the session cookie: the server adds isWatched for this user
    signal,
  });
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedAllMovies, error } = z.array(MovieSchema).safeParse(responseJson);
  if (error) throw error;
  return parsedAllMovies;
}
