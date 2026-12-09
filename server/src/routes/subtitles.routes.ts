import { Router } from 'express';
import { getSubtitleLanguages, streamSubtitles } from '../controllers/subtitles.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.get('/:movieId', requireAuth, getSubtitleLanguages);
router.get('/:movieId/:language.vtt', requireAuth, streamSubtitles);

export default router;
