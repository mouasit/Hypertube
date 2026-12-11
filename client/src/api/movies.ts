import { LanguageCodesSchema } from '../../../common/schema/Languages.schema';
import { ApiErrorSchema, MovieSchema, MoviesSchema } from '../../../common/schema/Movie.schema';
import { CriteriaParamsToDb } from '../../../common/types/Criteria.types';
import { Movie } from '../../../common/types/Movie.types';
import { serverUrl } from '../constants';
import type { LanguageCode } from '../../../common/types/Languages.types';

export async function getSubtitleLanguages({
  movieId,
  languages,
}: {
  movieId: string;
  languages: LanguageCode[];
}): Promise<LanguageCode[]> {
  const searchParams = new URLSearchParams({ languages: languages.join(',') });
  const response = await fetch(`${serverUrl}/subtitles/${movieId}?${searchParams}`, {
    credentials: 'include',
  });
  const { data: subtitleLanguages, error } = LanguageCodesSchema.safeParse(await response.json());
  if (error) throw error;
  return subtitleLanguages;
}

export async function getPopularMovie(): Promise<Movie> {
  const response = await fetch(`${serverUrl}/movies/popular`);
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedPopularMovie, error } = MovieSchema.safeParse(responseJson);
  if (error) throw error;
  return parsedPopularMovie;
}

export async function getMovie(movieId: string): Promise<Movie> {
  const response = await fetch(`${serverUrl}/movies/${movieId}`, { credentials: 'include' });
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedMovie, error } = MovieSchema.safeParse(responseJson);
  if (error) throw error;
  return parsedMovie;
}

export async function getNewReleasesMovies(): Promise<Movie[]> {
  const response = await fetch(`${serverUrl}/movies/newReleases`);
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedNewReleasesMovies, error } = MoviesSchema.safeParse(responseJson);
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
  const response = await fetch(`${serverUrl}/movies/all?${searchParams}`, {
    credentials: 'include',
    signal,
  });
  const responseJson = await response.json();
  const { data: apiError } = ApiErrorSchema.safeParse(responseJson);
  if (apiError) throw new Error(apiError.message);
  const { data: parsedAllMovies, error } = MoviesSchema.safeParse(responseJson);
  if (error) throw error;
  return parsedAllMovies;
}
