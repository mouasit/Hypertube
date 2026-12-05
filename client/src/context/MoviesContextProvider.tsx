import { createContext, useContext, useEffect, useState } from 'react';
import { Movie } from '../../../common/types/Movie.types';
import { getNewReleasesMovies, getPopularMovie } from '../api/movies';
import { AuthContext } from './AuthContextProvider';

export const MoviesContext = createContext<{
  popularMovie: Movie | null;
  newReleasesMovies: Movie[] | null;
  openedMovieCodes: Set<string>; // movies opened since the page loaded: watched right away, before any new fetch
  setMovieWatched: (imdbCode: string) => void;
}>({
  popularMovie: null,
  newReleasesMovies: null,
  openedMovieCodes: new Set(),
  setMovieWatched: () => {},
});

export function MoviesContextProvider({ children }: { children: React.ReactNode }) {
  const [popularMovie, setPopularMovie] = useState<Movie | null>(null);
  const [newReleasesMovies, setNewReleasesMovies] = useState<Movie[] | null>(null);
  const [openedMovieCodes, setOpenedMovieCodes] = useState<Set<string>>(new Set());
  const { user } = useContext(AuthContext);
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
  // fetch again on login / logout: isWatched depends on who is logged in
  useEffect(() => {
    fetchMovies();
    setOpenedMovieCodes(new Set()); // another user: forget what the previous one opened
  }, [user]);

  // the user opened a movie: every card of it (in any list) shows "watched" right away, no reload
  function setMovieWatched(imdbCode: string) {
    setOpenedMovieCodes((codes) => (codes.has(imdbCode) ? codes : new Set(codes).add(imdbCode)));
  }

  return (
    <MoviesContext.Provider
      value={{ popularMovie, newReleasesMovies, openedMovieCodes, setMovieWatched }}
    >
      {children}
    </MoviesContext.Provider>
  );
}
