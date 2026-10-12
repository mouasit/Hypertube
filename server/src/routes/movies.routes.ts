import { Router } from 'express';
import {
  getAllMovies,
  getNewReleasesMovies,
  getPopularMovie,
} from '../controllers/movies.controller';

const router = Router();
router.get('/popular', getPopularMovie);
router.get('/newReleases', getNewReleasesMovies);
router.get('/all', getAllMovies);

export default router;
