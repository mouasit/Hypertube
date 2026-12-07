import { Router } from 'express';
import { getMovieById, getMovies } from '../controllers/movies.controller';

const router = Router();

router.get('/movies', getMovies);
router.get('/movies/:id', getMovieById);

export default router;
