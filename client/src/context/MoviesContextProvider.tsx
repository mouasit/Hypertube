import { createContext, useEffect, useState } from 'react';
import { Movie } from '../../../common/types/Movie.types';
import { getNewReleasesMovies, getPopularMovie } from '../api/movies';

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

  async function fetchMovies() {
    const fetchedPopularMovie: Movie | null = await getPopularMovie().catch((error) => {
      console.error(error);
      return null;
    });
    setPopularMovie(fetchedPopularMovie);
    const fetchedNewReleasesMovies: Movie[] | null = await getNewReleasesMovies().catch((error) => {
      console.error(error);
      return null;
    });
    setNewReleasesMovies(fetchedNewReleasesMovies);
  }

  useEffect(() => {
    fetchMovies();
  }, []);

  return (
    <MoviesContext.Provider value={{ popularMovie, newReleasesMovies }}>
      {children}
    </MoviesContext.Provider>
  );
}
