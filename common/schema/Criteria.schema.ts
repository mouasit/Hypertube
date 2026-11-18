import z from 'zod';

export const CriterionSortSchema = z.enum(['recentlyAdded', 'year', 'titleAZ', 'rating']);

export const CriteriaParamsToDbSchema = z.object({
  sort: CriterionSortSchema,
  searchedMovieName: z.string().trim().optional(),
  category: z.union([z.literal('all'), z.string()]),
  year: z.union([z.literal('all'), z.string()]),
  rating: z.union([z.literal('all'), z.string()]),
});
