import z from 'zod';
import { LanguageCodeSchema, LanguageSchema } from '../schema/Languages.schema';

export type LanguageCode = z.infer<typeof LanguageCodeSchema>;
export type Language = z.infer<typeof LanguageSchema>;
