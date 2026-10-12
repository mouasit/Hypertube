import z from 'zod';
import { CastSchema, MovieSchema, TmdbMovieSchema, YtsMovieSchema } from '../schema/Movie.schema';

export type YtsMovie = z.infer<typeof YtsMovieSchema>;
export type TmdbMovie = z.infer<typeof TmdbMovieSchema>;
export type Cast = z.infer<typeof CastSchema>;
export type Movie = z.infer<typeof MovieSchema>;
