export type FilterId = 'genre' | 'year' | 'rating';
export type FilterOption = { name: string | number; selected: boolean };
export type Filter = {
  id: FilterId;
  options: FilterOption[];
};
