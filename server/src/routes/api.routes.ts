import express, { Router } from 'express';
import {
  createComment,
  deleteComment,
  getComment,
  getLatestComments,
  getMovieComments,
  updateComment,
} from '../controllers/comments.controller';
import { getMovieById, getMovies } from '../controllers/movies.controller';
import { createAccessToken, createApiClient } from '../controllers/oauth.controller';
import { getUser, getUsers, updateUser } from '../controllers/users.controller';
import { requireApiAuth, requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/clients', requireAuth, createApiClient);
router.post('/oauth/token', express.urlencoded({ extended: false }), createAccessToken);

router.get('/users', requireApiAuth, getUsers);
router.get('/users/:id', requireApiAuth, getUser);
router.patch('/users/:id', requireApiAuth, updateUser);

router.get('/movies', getMovies);
router.get('/movies/:id', getMovieById);
router.get('/movies/:id/comments', requireApiAuth, getMovieComments);

router.get('/comments', requireApiAuth, getLatestComments);
router.post('/comments', requireApiAuth, createComment);
router.get('/comments/:id', requireApiAuth, getComment);
router.patch('/comments/:id', requireApiAuth, updateComment);
router.delete('/comments/:id', requireApiAuth, deleteComment);

export default router;
