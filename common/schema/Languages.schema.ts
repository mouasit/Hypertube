import z from 'zod';

export const LanguagesSchema = z.object({
  code: z.enum(['en', 'fr', 'es', 'ar']),
  name: z.string(),
});
