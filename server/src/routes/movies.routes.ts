import { Router } from 'express';
import { getMovieComments } from '../controllers/comments.controller';
import {
  getAllMovies,
  getMovieDetails,
  getNewReleasesMovies,
  getPopularMovie,
} from '../controllers/movies.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();
router.get('/popular', getPopularMovie);
router.get('/newReleases', getNewReleasesMovies);
router.get('/all', requireAuth, getAllMovies);
router.get('/:id', requireAuth, getMovieDetails);
router.get('/:id/comments', requireAuth, getMovieComments);

export default router;
