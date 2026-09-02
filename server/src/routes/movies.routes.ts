import { Router } from 'express';
import { getNewReleasesMovies, getPopularMovie } from '../controllers/movies.controller';

const router = Router();
router.get('/popular', getPopularMovie);
router.get('/newReleases', getNewReleasesMovies);

export default router;
