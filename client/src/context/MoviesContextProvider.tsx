import { createContext, useEffect, useState } from 'react';
import { Movie } from '../../../common/types/Movie.types';
import { getPopularMovie } from '../Api';

export const MoviesContext = createContext<{
  popularMovie: Movie | null;
}>({
  popularMovie: null,
});

export function MoviesContextProvider({ children }: { children: React.ReactNode }) {
  const [popularMovie, setPopularMovie] = useState<Movie | null>(null);
  useEffect(() => {
    getPopularMovie()
      .then((movie) => setPopularMovie(movie))
      .catch((error) => {
        console.error(error);
      });
  }, []);
  return <MoviesContext.Provider value={{ popularMovie }}>{children}</MoviesContext.Provider>;
}
