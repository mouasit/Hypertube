import { Router } from 'express';
import { createComment } from '../controllers/comments.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', requireAuth, createComment);

export default router;
