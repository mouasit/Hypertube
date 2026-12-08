import { Request, Response } from 'express';
import z from 'zod';
import { CriteriaParamsToDbSchema } from '../../../common/schema/Criteria.schema';
import {
  TmdbMovieCreditsSchema,
  TmdbMovieWithoutCreditsSchema,
  YtsMovieSchema,
} from '../../../common/schema/Movie.schema';
import { Cast, Movie, TmdbMovie, YtsMovie } from '../../../common/types/Movie.types';
import { CommentModel } from '../models/Comment.model';
import type { CriteriaParamsToDb } from '../../../common/types/Criteria.types';

const YTS_API_URL = 'https://movies-api.accel.li/api/v2/list_movies.json';
const TMDB_API_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_URL = 'https://image.tmdb.org/t/p/w1280';

async function getPopularMovieFromYts(): Promise<YtsMovie> {
  const response = await fetch(`${YTS_API_URL}?sort_by=download_count&limit=1`);
  const responseJson = await response.json();
  const unparsedMovie = responseJson.data.movies[0];
  const { data: parsedMovie, error } = YtsMovieSchema.safeParse(unparsedMovie);
  if (error) throw error;
  return parsedMovie;
}

async function getMovieFromTmdb(imdbCode: string): Promise<TmdbMovie | null> {
  const movieWithoutCreditsResponse = await fetch(
    `${TMDB_API_URL}/find/${imdbCode}?external_source=imdb_id&api_key=${process.env.TMDB_API_KEY}`,
  );
  const movieWithoutCreditsJson = await movieWithoutCreditsResponse.json();
  const unparsedMovieWithoutCredits = movieWithoutCreditsJson.movie_results[0];

  if (!unparsedMovieWithoutCredits) return null;

  const { data: parsedMovieWithoutCredits, error: errorMovieWithoutCredits } =
    TmdbMovieWithoutCreditsSchema.safeParse(unparsedMovieWithoutCredits);
  if (errorMovieWithoutCredits) throw errorMovieWithoutCredits;

  const movieCreidtsResponse = await fetch(
    `${TMDB_API_URL}/movie/${parsedMovieWithoutCredits.id}?api_key=${process.env.TMDB_API_KEY}&append_to_response=credits`,
  );
  const unparsedMovieCredits = await movieCreidtsResponse.json();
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
  const response = await fetch(`${YTS_API_URL}?sort_by=date_added&limit=50`);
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

async function getMovieFromYtsByImdbCode(imdbCode: string): Promise<YtsMovie | null> {
  const response = await fetch(`${YTS_API_URL}?query_term=${encodeURIComponent(imdbCode)}`);
  const responseJson = await response.json();
  const unparsedMovie = responseJson.data.movies?.[0];
  if (!unparsedMovie) return null;

  const { data: parsedMovie, error } = YtsMovieSchema.safeParse(unparsedMovie);
  if (error) throw error;
  if (parsedMovie.imdb_code !== imdbCode) return null;
  return parsedMovie;
}

async function getAllMoviesFromYts({
  limit,
  page,
  criteria,
}: {
  limit: number;
  page: number;
  criteria: CriteriaParamsToDb;
}): Promise<YtsMovie[]> {
  const sortParam: string =
    criteria.sort === 'recentlyAdded'
      ? 'date_added'
      : criteria.sort === 'titleAZ'
        ? 'title'
        : criteria.sort === 'rating'
          ? 'rating'
          : 'year';
  const orderParam: string = criteria.sort === 'titleAZ' ? 'asc' : 'desc';
  const searchParams = new URLSearchParams({
    sort_by: sortParam,
    order_by: orderParam,
    limit: String(limit),
    page: String(page),
  });
  if (criteria.category !== 'all') searchParams.set('genre', criteria.category);
  const queryTerm: string = [
    criteria.searchedMovieName,
    criteria.year !== 'all' ? criteria.year : '',
  ]
    .filter(Boolean)
    .join(' ');
  if (queryTerm) searchParams.set('query_term', queryTerm);
  if (criteria.rating !== 'all') searchParams.set('minimum_rating', criteria.rating);

  const response = await fetch(`${YTS_API_URL}?${searchParams}`);
  const responseJson = await response.json();
  let unparsedMovies = responseJson.data.movies;

  if (!unparsedMovies && criteria.searchedMovieName !== undefined) unparsedMovies = [];

  const { data: parsedMovies, error } = z.array(YtsMovieSchema).safeParse(unparsedMovies);
  if (error) throw error;
  return parsedMovies;
}

async function getMoviesWithTmdbInfo(ytsMoviesInfo: YtsMovie[]): Promise<Movie[]> {
  return Promise.all(
    ytsMoviesInfo.map(async (ytsMovieInfo) => {
      const tmdbMovieInfo: TmdbMovie | null = await getMovieFromTmdb(ytsMovieInfo.imdb_code).catch(
        (error) => {
          console.error(error);
          return null;
        },
      );
      return getMappedMovieInfo({ ytsMovieInfo, tmdbMovieInfo });
    }),
  );
}

export async function getNewReleasesMovies(_: Request, res: Response) {
  const ytsMoviesInfo: YtsMovie[] | null = await getNewReleasesMoviesFromYts(10).catch((error) => {
    console.error(error);
    return null;
  });

  if (ytsMoviesInfo) return res.send(await getMoviesWithTmdbInfo(ytsMoviesInfo));
  return res.status(502).json({ message: 'Failed to reach new releases movies API' });
}

export async function getAllMovies(req: Request, res: Response) {
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const { data: criteria, error } = CriteriaParamsToDbSchema.safeParse(req.query);
  if (error) return res.status(400).json({ message: 'Invalid criteria' });

  const ytsMoviesInfo: YtsMovie[] | null = await getAllMoviesFromYts({
    limit: 30,
    page,
    criteria,
  }).catch((error) => {
    console.error(error);
    return null;
  });

  if (ytsMoviesInfo) return res.send(await getMoviesWithTmdbInfo(ytsMoviesInfo));
  return res.status(502).json({ message: 'Failed to reach all movies API' });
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
    const popularMovie: Movie = getMappedMovieInfo({ ytsMovieInfo, tmdbMovieInfo });
    return res.send(popularMovie);
  }
  return res.status(502).json({ message: 'Failed to reach popular movie API' });
}

function getMappedMovieInfo({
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
    ...(ytsMovieInfo.rating !== undefined &&
      ytsMovieInfo.rating !== null && { rating: ytsMovieInfo.rating }),
    ...(ytsMovieInfo.year && { productionYear: ytsMovieInfo.year }),
    ...(ytsMovieInfo.runtime && { time: ytsMovieInfo.runtime }),
    ...(ytsMovieInfo.genres?.length && { categories: ytsMovieInfo.genres }),
    ...(cast && { cast }),
  };
  return popularMovie;
}

export async function getMovies(_: Request, res: Response) {
  try {
    const movies = await getAllMoviesFromYts({
      limit: 30,
      page: 1,
      criteria: { sort: 'rating', category: 'all', year: 'all', rating: 'all' },
    });
    return res.send(movies.map((movie) => ({ id: movie.imdb_code, name: movie.title })));
  } catch (error) {
    console.error(error);
    return res.status(502).json({ message: 'Failed to reach movies API' });
  }
}

export async function getMovieById(req: Request, res: Response) {
  const imdbCode = String(req.params.id);

  try {
    const movie = await getMovieFromYtsByImdbCode(imdbCode);
    if (!movie) return res.status(404).json({ message: 'Movie not found' });
    const commentsCount = await CommentModel.countDocuments({ movieId: imdbCode });

    return res.send({
      id: movie.imdb_code,
      name: movie.title,
      rating: movie.rating,
      productionYear: movie.year,
      length: movie.runtime,
      subtitles: [],
      commentsCount,
    });
  } catch (error) {
    console.error(error);
    return res.status(502).json({ message: 'Failed to reach movies API' });
  }
}
