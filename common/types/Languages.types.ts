import z from 'zod';
import { LanguagesSchema } from '../schema/Languages.schema';

export type Languages = z.infer<typeof LanguagesSchema>;
