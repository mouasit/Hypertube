import z from 'zod';
import { CriteriaParamsToDbSchema, CriterionSortSchema } from '../schema/Criteria.schema';

export type CriterionSort = z.infer<typeof CriterionSortSchema>;
export type CriteriaParamsToDb = z.infer<typeof CriteriaParamsToDbSchema>;
export type CriterionId = 'sort' | 'genre' | 'year' | 'rating';
export type CriterionOption = { value: string | CriterionSort | number; selected: boolean };
export type Criterion = {
  id: CriterionId;
  options: CriterionOption[];
};
