import z from 'zod';
import { LanguageSchema } from '../schema/Languages.schema';

export type Language = z.infer<typeof LanguageSchema>;
