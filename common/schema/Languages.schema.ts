import z from 'zod';

export const LanguageSchema = z.object({
  code: z.enum(['en', 'fr', 'es']),
  name: z.string(),
});
