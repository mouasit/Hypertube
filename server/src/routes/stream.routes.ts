import { Router } from 'express';
import { streamMovie } from '../controllers/stream.controller';

const router = Router();

router.get('/:movieId', streamMovie);

export default router;
