import { Router } from 'express';
import {
  getAllMovies,
  getCategories,
  getNewReleasesMovies,
  getPopularMovie,
} from '../controllers/movies.controller';

const router = Router();
router.get('/popular', getPopularMovie);
router.get('/newReleases', getNewReleasesMovies);
router.get('/all', getAllMovies);
router.get('/categories', getCategories);

export default router;
