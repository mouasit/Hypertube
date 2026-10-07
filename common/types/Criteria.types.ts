import z from 'zod';
import { AllMoviesCriteriaFormDbSchema } from '../schema/Criteria.schema';

export type CriterionId = 'sort' | 'genre' | 'year' | 'rating';
export type CriterionOption = { value: string | number; selected: boolean };
export type Criterion = {
  id: CriterionId;
  options: CriterionOption[];
};
export type AllMoviesCriteria = z.infer<typeof AllMoviesCriteriaFormDbSchema>;
