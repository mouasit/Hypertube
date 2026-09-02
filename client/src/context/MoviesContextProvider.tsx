import { createContext, useEffect, useState } from 'react';
import { Movie } from '../../../common/types/Movie.types';
import { getNewReleasesMovies, getPopularMovie } from '../Api';

export const MoviesContext = createContext<{
  popularMovie: Movie | null;
  newReleasesMovies: Movie[] | null;
}>({
  popularMovie: null,
  newReleasesMovies: null,
});

export function MoviesContextProvider({ children }: { children: React.ReactNode }) {
  const [popularMovie, setPopularMovie] = useState<Movie | null>(null);
  const [newReleasesMovies, setNewReleasesMovies] = useState<Movie[] | null>(null);
  useEffect(() => {
    getPopularMovie()
      .then((movie) => setPopularMovie(movie))
      .catch((error) => {
        console.error(error);
      });

    getNewReleasesMovies()
      .then((movies) => setNewReleasesMovies(movies))
      .catch((error) => {
        console.error(error);
      });
  }, []);
  return (
    <MoviesContext.Provider value={{ popularMovie, newReleasesMovies }}>
      {children}
    </MoviesContext.Provider>
  );
}
