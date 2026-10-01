import z from 'zod';
import { MovieSchema } from '../../common/schema/Movie.schema';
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

export async function getAllMovies({ pageNumber }: { pageNumber: number }): Promise<Movie[]> {
  const response = await fetch(`${serverHost}/movies/all?page=${pageNumber}`);
  const responseJson = await response.json();
  const { data: parsedAllMovies, error } = z.array(MovieSchema).safeParse(responseJson);
  if (error) throw error;
  return parsedAllMovies;
}

export async function getCategories(): Promise<string[]> {
  const response = await fetch(`${serverHost}/movies/categories`);
  const responseJson = await response.json();
  const { data: parsedCategories, error } = z.array(z.string()).safeParse(responseJson);
  if (error) throw error;
  return parsedCategories;
}
