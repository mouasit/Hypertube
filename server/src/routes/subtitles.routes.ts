import { Router } from 'express';
import { getSubtitleLanguages, streamSubtitles } from '../controllers/subtitles.controller';

const router = Router();

router.get('/:movieId', getSubtitleLanguages);
router.get('/:movieId/:language.vtt', streamSubtitles);

export default router;
