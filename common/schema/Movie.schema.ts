import z from 'zod';

const CastPersonSchema = z.object({
  name: z.string().optional(),
  character: z.string().optional(),
  profileImageUrl: z.string().optional(),
});

export const CastSchema = z.object({
  actors: z.array(CastPersonSchema).optional(),
  directors: z.array(CastPersonSchema).optional(),
  producers: z.array(CastPersonSchema).optional(),
});

export const TmdbMovieCreditsSchema = z.object({
  credits: z
    .object({
      cast: z
        .array(
          z.object({
            name: z.string().nullish(),
            character: z.string().nullish(),
            profile_path: z.string().nullish(),
          }),
        )
        .nullish(),
      crew: z
        .array(
          z.object({
            job: z.string().nullish(),
            name: z.string().nullish(),
            profile_path: z.string().nullable().nullish(),
          }),
        )
        .nullish(),
    })
    .nullish(),
  overview: z.string().nullish(),
});

export const YtsMovieSchema = z.object({
  imdb_code: z.string(),
  title: z.string().trim().min(1),
  year: z.number().nullish(),
  rating: z.number().nullish(),
  genres: z.array(z.string()).nullish(),
  summary: z.string().nullish(),
  runtime: z.number().nullish(),
  large_cover_image: z.string(),
});

export const TmdbMovieWithoutCreditsSchema = z.object({
  id: z.number(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
});

export const TmdbMovieSchema = TmdbMovieWithoutCreditsSchema.extend({
  credits: TmdbMovieCreditsSchema.nullish(),
});

export const MovieSchema = z.object({
  imdbCode: z.string(),
  name: z.string(),
  description: z.string().optional(),
  thumbUrl: z.string().optional(),
  backdropImageUrl: z.string().optional(),
  rating: z.number().optional(),
  productionYear: z.number().optional(),
  time: z.number().optional(),
  categories: z.array(z.string()).optional(),
  cast: CastSchema.optional(),
});

export const MoviesSchema = z.array(MovieSchema);

export const ApiErrorSchema = z.object({
  message: z.string(),
});
