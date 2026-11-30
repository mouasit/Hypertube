import { Router } from 'express';
import {
  authorizated42,
  authorization42,
  login,
  logout,
  me,
  register,
  resendVerification,
  verifyEmail,
} from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);

router.get('/42', authorization42);
router.get('/callback', authorizated42);

export default router;
