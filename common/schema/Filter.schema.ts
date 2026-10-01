import z from 'zod';

export const TmdbGenresSchema = z.object({
  genres: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
    }),
  ),
});
