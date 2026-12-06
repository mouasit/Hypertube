import { Router } from 'express';
import {
  getSubtitleLanguages,
  streamMovie,
  streamSubtitles,
} from '../controllers/stream.controller';

const router = Router();

router.get('/:movieId', streamMovie);
router.get('/:movieId/subtitles', getSubtitleLanguages);
router.get('/:movieId/subtitles/:language.vtt', streamSubtitles);

export default router;
