import { Router } from 'express';
import { streamMovie, streamSubtitles } from '../controllers/stream.controller';

const router = Router();

router.get('/:movieId', streamMovie);
router.get('/:movieId/subtitles.vtt', streamSubtitles);

export default router;
