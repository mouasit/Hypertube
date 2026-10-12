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
