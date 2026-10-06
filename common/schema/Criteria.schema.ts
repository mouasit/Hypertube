import z from 'zod';

export const AllMoviesCriteriaFormDbSchema = z.object({
  category: z.union([z.literal('all'), z.string().min(1)]).default('all'),
  year: z.union([z.literal('all'), z.string().regex(/^\d{4}$/)]).default('all'),
  rating: z.union([z.literal('all'), z.string().regex(/^\d$/)]).default('all'),
});
