import z from 'zod';
import {
  CastPersonSchema,
  CastSchema,
  MovieSchema,
  TmdbMovieSchema,
  YtsMovieSchema,
} from '../schema/Movie.schema';

export type CastPerson = z.infer<typeof CastPersonSchema>;
export type Cast = z.infer<typeof CastSchema>;
export type YtsMovie = z.infer<typeof YtsMovieSchema>;
export type TmdbMovie = z.infer<typeof TmdbMovieSchema>;
export type Movie = z.infer<typeof MovieSchema>;
