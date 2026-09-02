import { Request, Response } from 'express';
import { TmdbMovieSchema, YtsMovieSchema } from '../../../common/schema/Movie.schema';
import { Movie, TmdbMovie, YtsMovie } from '../../../common/types/Movie.types';

type CrewMemberFromApi = { name: string; profile_path: string | null };

const YTS_API_URL = 'https://movies-api.accel.li/api/v2/list_movies.json';
const TMDB_API_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_URL = 'https://image.tmdb.org/t/p/w1280';

// Retries a fetch a couple of times before giving up, so a one-off network
// blip (e.g. ETIMEDOUT) doesn't fail the whole request.
async function fetchWithRetry(
  url: string,
  retries = 2,
  delayMs = 500,
): Promise<globalThis.Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url);
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function getPopularMovieFromYts(): Promise<YtsMovie> {
  const response = await fetchWithRetry(`${YTS_API_URL}?sort_by=download_count&limit=1`);
  const responseJson = await response.json();
  const movie = responseJson.data.movies[0];
  const unparsedMovie = {
    imdbCode: movie.imdb_code,
    // torrents: movie.torrents,
  };

  const { data: parsedMovie, error } = YtsMovieSchema.safeParse(unparsedMovie);
  if (error) throw error;
  return parsedMovie;
}

async function getMovieFromTmdb(imdbCode: string): Promise<TmdbMovie | null> {
  const response = await fetchWithRetry(
    `${TMDB_API_URL}/find/${imdbCode}?external_source=imdb_id&api_key=${process.env.TMDB_API_KEY}`,
  );
  const responseJson = await response.json();
  const movie = responseJson.movie_results[0];

  if (!movie) {
    return null;
  }

  const movieCreidtsResponse = await fetchWithRetry(
    `${TMDB_API_URL}/movie/${movie.id}?api_key=${process.env.TMDB_API_KEY}&append_to_response=credits`,
  );
  const movieCreidtsResponseJson = await movieCreidtsResponse.json();

  const unparsedCast = {
    actors: movieCreidtsResponseJson.credits.cast.slice(0, 5).map((person: CrewMemberFromApi) => ({
      name: person.name,
      profileImageUrl: person.profile_path ? `${TMDB_IMAGE_URL}${person.profile_path}` : null,
    })),
    directors: movieCreidtsResponseJson.credits.crew
      .filter((member: { job: string }) => member.job === 'Director')
      .map((person: CrewMemberFromApi) => ({
        name: person.name,
        profileImageUrl: person.profile_path ? `${TMDB_IMAGE_URL}${person.profile_path}` : null,
      })),
  };
  const unparsedCategories = movieCreidtsResponseJson.genres.map(
    (genre: { name: string }) => genre.name,
  );

  const unparsedMovie = {
    name: movie.title,
    description: movieCreidtsResponseJson.overview,
    thumbUrl: movie.poster_path ? `${TMDB_IMAGE_URL}${movie.poster_path}` : null,
    backdropImageUrl: movie.backdrop_path ? `${TMDB_BACKDROP_URL}${movie.backdrop_path}` : null,
    rating: movie.vote_average,
    productionYear: movie.release_date ? Number(movie.release_date.slice(0, 4)) : null,
    time: movieCreidtsResponseJson.runtime,
    categories: unparsedCategories,
    cast: unparsedCast,
  };

  const { data: parsedMovie, error } = TmdbMovieSchema.safeParse(unparsedMovie);
  if (error) throw error;
  return parsedMovie;
}

async function getNewReleasesMoviesFromYts(limit: number): Promise<YtsMovie[]> {
  // date_added sorts newest to oldest by default, matching "latest to oldest".
  // Fetch a larger pool since many recently-added torrents are re-uploads of old movies,
  // then keep only movies actually released this year.
  const response = await fetchWithRetry(`${YTS_API_URL}?sort_by=date_added&limit=50`);
  const responseJson = await response.json();
  const currentYear = new Date().getFullYear();
  const movies = responseJson.data.movies.filter(
    (movie: { year: number }) => movie.year === currentYear,
  );

  const parsedMovies: YtsMovie[] = [];
  for (const movie of movies) {
    if (parsedMovies.length >= limit) break;
    const unparsedMovie = { imdbCode: movie.imdb_code };
    const { data: parsedMovie, error } = YtsMovieSchema.safeParse(unparsedMovie);
    if (error) {
      console.error(error);
      continue;
    }
    parsedMovies.push(parsedMovie);
  }
  return parsedMovies;
}

export async function getNewReleasesMovies(_: Request, res: Response) {
  const ytsMoviesInfo: YtsMovie[] | null = await getNewReleasesMoviesFromYts(10).catch((error) => {
    console.error(error);
    return null;
  });

  if (ytsMoviesInfo) {
    const tmdbmoviesInfo = await Promise.all(
      ytsMoviesInfo.map(async (ytsMovieInfo) => {
        const tmdbMovieInfo: TmdbMovie | null = await getMovieFromTmdb(ytsMovieInfo.imdbCode).catch(
          (error) => {
            console.error(error);
            return null;
          },
        );
        return {
          ...ytsMovieInfo,
          ...(tmdbMovieInfo && { ...tmdbMovieInfo }),
        };
      }),
    );
    res.send(tmdbmoviesInfo);
  }
  res.status(502).json({ message: 'Failed to reach new releases movies API' });
}

export async function getPopularMovie(_: Request, res: Response) {
  const ytsMovieInfo: YtsMovie | null = await getPopularMovieFromYts().catch((error) => {
    console.error(error);
    return null;
  });
  if (ytsMovieInfo) {
    const tmdbMovieInfo: TmdbMovie | null = await getMovieFromTmdb(ytsMovieInfo.imdbCode).catch(
      (error) => {
        console.error(error);
        return null;
      },
    );
    if (!tmdbMovieInfo)
      console.error(`Movie imdb_code: ${ytsMovieInfo.imdbCode} not found on TMDB`);
    return res.send({
      ...ytsMovieInfo,
      ...(tmdbMovieInfo && { ...tmdbMovieInfo }),
    });
  }
  res.status(502).json({ message: 'Failed to reach popular movie API' });
}
