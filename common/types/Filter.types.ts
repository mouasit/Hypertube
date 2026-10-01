import z from 'zod';
import { AllMoviesFiltersFormDbSchema } from '../schema/Filter.schema';

export type FilterId = 'genre' | 'year' | 'rating';
export type FilterOption = { name: string | number; selected: boolean };
export type Filter = {
  id: FilterId;
  options: FilterOption[];
};
export type AllMoviesFilters = z.infer<typeof AllMoviesFiltersFormDbSchema>;
