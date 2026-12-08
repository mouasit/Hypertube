import { Router } from 'express';
import {
  finishFortyTwoLogin,
  finishGoogleLogin,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resendVerification,
  resetPassword,
  startFortyTwoLogin,
  startGoogleLogin,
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
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.get('/42', startFortyTwoLogin);
router.get('/42/callback', finishFortyTwoLogin);

router.get('/google', startGoogleLogin);
router.get('/google/callback', finishGoogleLogin);

export default router;
