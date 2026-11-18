import z from 'zod';
import {
  ApiErrorSchema,
  CastSchema,
  MovieSchema,
  TmdbMovieSchema,
  YtsMovieSchema,
} from '../schema/Movie.schema';

export type YtsMovie = z.infer<typeof YtsMovieSchema>;
export type TmdbMovie = z.infer<typeof TmdbMovieSchema>;
export type Cast = z.infer<typeof CastSchema>;
export type Movie = z.infer<typeof MovieSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
