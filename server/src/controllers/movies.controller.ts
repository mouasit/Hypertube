import { Request, Response } from 'express';
import z from 'zod';
import {
  TmdbMovieCreditsSchema,
  TmdbMovieWithoutCreditsSchema,
  YtsMovieSchema,
} from '../../../common/schema/Movie.schema';
import { Cast, Movie, TmdbMovie, YtsMovie } from '../../../common/types/Movie.types';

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
  const unparsedMovie = responseJson.data.movies[0];
  const { data: parsedMovie, error } = YtsMovieSchema.safeParse(unparsedMovie);
  if (error) throw error;
  return parsedMovie;
}

async function getMovieFromTmdb(imdbCode: string): Promise<TmdbMovie | null> {
  const movieWithoutCreditsResponse = await fetchWithRetry(
    `${TMDB_API_URL}/find/${imdbCode}?external_source=imdb_id&api_key=${process.env.TMDB_API_KEY}`,
  );
  const movieWithoutCreditsJson = await movieWithoutCreditsResponse.json();
  const unparsedMovieWithoutCredits = movieWithoutCreditsJson.movie_results[0];

  if (!unparsedMovieWithoutCredits) return null;

  const { data: parsedMovieWithoutCredits, error: errorMovieWithoutCredits } =
    TmdbMovieWithoutCreditsSchema.safeParse(unparsedMovieWithoutCredits);
  if (errorMovieWithoutCredits) throw errorMovieWithoutCredits;

  const movieCreidtsResponse = await fetchWithRetry(
    `${TMDB_API_URL}/movie/${parsedMovieWithoutCredits.id}?api_key=${process.env.TMDB_API_KEY}&append_to_response=credits`,
  );
  const unparsedMovieCredits = await movieCreidtsResponse.json();
  // const unparsedCast = {
  //   actors: movieCreidtsResponseJson.credits.cast.slice(0, 5).map((person: CrewMemberFromApi) => ({
  //     name: person.name,
  //     profileImageUrl: person.profile_path ? `${TMDB_IMAGE_URL}${person.profile_path}` : null,
  //   })),
  //   directors: movieCreidtsResponseJson.credits.crew
  //     .filter((member: { job: string }) => member.job === 'Director')
  //     .map((person: CrewMemberFromApi) => ({
  //       name: person.name,
  //       profileImageUrl: person.profile_path ? `${TMDB_IMAGE_URL}${person.profile_path}` : null,
  //     })),
  // };
  // const unparsedCategories = movieCreidtsResponseJson.genres.map(
  //   (genre: { name: string }) => genre.name,
  // );

  // const unparsedMovie = {
  //   name: movie.title,
  //   description: movieCreidtsResponseJson.overview,
  //   thumbUrl: movie.poster_path ? `${TMDB_IMAGE_URL}${movie.poster_path}` : null,
  //   backdropImageUrl: movie.backdrop_path ? `${TMDB_BACKDROP_URL}${movie.backdrop_path}` : null,
  //   rating: movie.vote_average,
  //   productionYear: movie.release_date ? Number(movie.release_date.slice(0, 4)) : null,
  //   time: movieCreidtsResponseJson.runtime,
  //   categories: unparsedCategories,
  //   cast: unparsedCast,
  // };

  const { data: parsedMovieCredits, error: errorMovieCredits } =
    TmdbMovieCreditsSchema.safeParse(unparsedMovieCredits);
  if (errorMovieCredits) console.error(errorMovieCredits);
  const movie: TmdbMovie = {
    ...parsedMovieWithoutCredits,
    ...(parsedMovieCredits && {
      credits: parsedMovieCredits,
    }),
  };
  return movie;
}

async function getNewReleasesMoviesFromYts(limit: number): Promise<YtsMovie[]> {
  const response = await fetchWithRetry(`${YTS_API_URL}?sort_by=date_added&limit=50`);
  const responseJson = await response.json();
  const unparsedMovies = responseJson.data.movies;
  const { data: parsedMovies, error } = z.array(YtsMovieSchema).safeParse(unparsedMovies);
  if (error) throw error;
  const currentYear = new Date().getFullYear();

  const moviesReleasedInCurrentYear: YtsMovie[] = [];
  for (const parsedMovie of parsedMovies) {
    if (moviesReleasedInCurrentYear.length >= limit) break;
    if (parsedMovie.year === currentYear) moviesReleasedInCurrentYear.push(parsedMovie);
  }
  return moviesReleasedInCurrentYear;
}

export async function getNewReleasesMovies(_: Request, res: Response) {
  const ytsMoviesInfo: YtsMovie[] | null = await getNewReleasesMoviesFromYts(10).catch((error) => {
    console.error(error);
    return null;
  });

  if (ytsMoviesInfo) {
    const newReleasesMovies: Movie[] = await Promise.all(
      ytsMoviesInfo.map(async (ytsMovieInfo) => {
        const tmdbMovieInfo: TmdbMovie | null = await getMovieFromTmdb(
          ytsMovieInfo.imdb_code,
        ).catch((error) => {
          console.error(error);
          return null;
        });
        const newReleasesMovie: Movie = getMappedPopularMovie({ ytsMovieInfo, tmdbMovieInfo });
        return newReleasesMovie;
      }),
    );
    return res.send(newReleasesMovies);
  }
  return res.status(502).json({ message: 'Failed to reach new releases movies API' });
}

export async function getPopularMovie(_: Request, res: Response) {
  const ytsMovieInfo: YtsMovie | null = await getPopularMovieFromYts().catch((error) => {
    console.error(error);
    return null;
  });
  if (ytsMovieInfo) {
    const tmdbMovieInfo: TmdbMovie | null = await getMovieFromTmdb(ytsMovieInfo.imdb_code).catch(
      (error) => {
        console.error(error);
        return null;
      },
    );
    if (!tmdbMovieInfo)
      console.error(`Movie imdb_code: ${ytsMovieInfo.imdb_code} not found on TMDB`);
    const popularMovie: Movie = getMappedPopularMovie({ ytsMovieInfo, tmdbMovieInfo });
    return res.send(popularMovie);
  }
  return res.status(502).json({ message: 'Failed to reach popular movie API' });
}

function getMappedPopularMovie({
  ytsMovieInfo,
  tmdbMovieInfo,
}: {
  ytsMovieInfo: YtsMovie;
  tmdbMovieInfo: TmdbMovie | null;
}): Movie {
  const description: string | undefined | null =
    tmdbMovieInfo?.credits?.overview || ytsMovieInfo.summary;
  const thumbUrl: string | undefined = tmdbMovieInfo?.poster_path
    ? `${TMDB_IMAGE_URL}${tmdbMovieInfo.poster_path}`
    : ytsMovieInfo.large_cover_image
      ? `${TMDB_IMAGE_URL}${ytsMovieInfo.large_cover_image}`
      : undefined;
  const backdropImageUrl: string | undefined = tmdbMovieInfo?.backdrop_path
    ? `${TMDB_BACKDROP_URL}${tmdbMovieInfo.backdrop_path}`
    : ytsMovieInfo.large_cover_image
      ? `${TMDB_BACKDROP_URL}${ytsMovieInfo.large_cover_image}`
      : undefined;
  const rating: number | undefined | null = tmdbMovieInfo?.vote_average || ytsMovieInfo.rating;
  const productionYear: number | undefined | null = tmdbMovieInfo?.release_date
    ? Number(tmdbMovieInfo.release_date.slice(0, 4))
    : ytsMovieInfo.year;
  const time: number | undefined | null = tmdbMovieInfo?.credits?.runtime || ytsMovieInfo.runtime;
  const categories: string[] | undefined | null = tmdbMovieInfo?.credits?.genres
    ? tmdbMovieInfo?.credits?.genres
        .map((genre) => {
          if (genre.name) return genre.name;
        })
        .filter((genre) => genre !== undefined)
    : ytsMovieInfo.genres;

  const cast: Cast | undefined = tmdbMovieInfo?.credits?.credits
    ? {
        actors: tmdbMovieInfo.credits.credits.cast?.slice(0, 5).map((person) => ({
          name: person.name || undefined,
          profileImageUrl: person.profile_path
            ? `${TMDB_IMAGE_URL}${person.profile_path}`
            : undefined,
        })),
        directors: tmdbMovieInfo.credits.credits.crew
          ?.filter((member) => member.job === 'Director')
          .map((person) => ({
            name: person.name || undefined,
            profileImageUrl: person.profile_path
              ? `${TMDB_IMAGE_URL}${person.profile_path}`
              : undefined,
          })),
      }
    : undefined;

  const popularMovie: Movie = {
    imdbCode: ytsMovieInfo.imdb_code,
    name: ytsMovieInfo.title,
    ...(description && { description }),
    ...(thumbUrl && { thumbUrl }),
    ...(backdropImageUrl && { backdropImageUrl }),
    ...(rating !== undefined && rating !== null && { rating }),
    ...(productionYear && { productionYear }),
    ...(time && { time }),
    ...(categories?.length && { categories }),
    ...(cast && { cast }),
  };
  return popularMovie;
}
