import { Router } from 'express';
import { streamMovie } from '../controllers/stream.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.get('/:movieId', requireAuth, streamMovie);

export default router;
