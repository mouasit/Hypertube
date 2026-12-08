import z from 'zod';

export const LanguageCodeSchema = z.enum(['en', 'fr', 'es']);

export const LanguageCodesSchema = z.array(LanguageCodeSchema);

export const LanguageSchema = z.object({
  code: LanguageCodeSchema,
  name: z.string(),
});
