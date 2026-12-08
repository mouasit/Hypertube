import { Request, Response } from 'express';
import { LanguageCodeSchema } from '../../../common/schema/Languages.schema';
import { getSubtitles } from '../services/subtitles';
import type { LanguageCode } from '../../../common/types/Languages.types';

export async function getSubtitleLanguages(req: Request, res: Response) {
  const movieId = String(req.params.movieId);
  const askedLanguages: LanguageCode[] = String(req.query.languages ?? '')
    .split(',')
    .filter((language): language is LanguageCode => LanguageCodeSchema.safeParse(language).success);

  const availableLanguages: LanguageCode[] = [];
  for (const language of new Set(askedLanguages)) {
    if (await getSubtitles({ movieId, language })) availableLanguages.push(language);
  }
  return res.status(200).json(availableLanguages);
}

export async function streamSubtitles(req: Request, res: Response) {
  const movieId = String(req.params.movieId);
  const { data: language } = LanguageCodeSchema.safeParse(req.params.language);
  if (!language) return res.status(404).json({ message: 'subtitlesNotFound' });

  const vtt: string | null = await getSubtitles({ movieId, language });
  if (vtt === null) return res.status(404).json({ message: 'subtitlesNotFound' });
  return res.status(200).type('text/vtt; charset=utf-8').send(vtt);
}
