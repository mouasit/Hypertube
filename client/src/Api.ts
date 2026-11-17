import z from 'zod';
import { MovieSchema } from '../../common/schema/Movie.schema';
import { CriteriaParamsToDb } from '../../common/types/Criteria.types';
import { Movie } from '../../common/types/Movie.types';

const serverHost: string = 'http://localhost:3000';

export async function getPopularMovie(): Promise<Movie> {
  const response = await fetch(`${serverHost}/movies/popular`);
  const responseJson = await response.json();
  const { data: parsedPopularMovie, error } = MovieSchema.safeParse(responseJson);
  if (error) throw error;
  return parsedPopularMovie;
}

export async function getNewReleasesMovies(): Promise<Movie[]> {
  const response = await fetch(`${serverHost}/movies/newReleases`);
  const responseJson = await response.json();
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
  const response = await fetch(`${serverHost}/movies/all?${searchParams}`, {
    signal,
  });
  const responseJson = await response.json();
  const { data: parsedAllMovies, error } = z.array(MovieSchema).safeParse(responseJson);
  if (error) throw error;
  return parsedAllMovies;
}
