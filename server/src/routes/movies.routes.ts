import { Router } from 'express';
import { getPopularMovie } from '../controllers/movies.controller';

const router = Router();
router.get('/popular', getPopularMovie);

export default router;
