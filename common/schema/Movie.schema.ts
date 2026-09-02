import z from 'zod';

export const CastPersonSchema = z.object({
  name: z.string().optional(),
  profileImageUrl: z.string().optional(),
});

export const CastSchema = z.object({
  actors: z.array(CastPersonSchema),
  directors: z.array(CastPersonSchema),
});

export const YtsMovieSchema = z.object({
  imdbCode: z.string(),
});

export const TmdbMovieSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  thumbUrl: z.string().optional(),
  backdropImageUrl: z.string().optional(),
  categories: z.array(z.string()).optional(),
  rating: z.number().optional(),
  productionYear: z.number().optional(),
  time: z.number().optional(),
  cast: CastSchema.optional(),
});

export const MovieSchema = YtsMovieSchema.extend(TmdbMovieSchema.shape);
