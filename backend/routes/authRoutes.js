import express from 'express';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  getGoogleOAuthStatus,
  startGoogleOAuth,
  handleGoogleOAuthCallback,
  exchangeGoogleOAuthCode,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getCurrentUser);

router.get('/google/status', getGoogleOAuthStatus);
router.get('/google', startGoogleOAuth);
router.get('/google/callback', handleGoogleOAuthCallback);
router.post('/google/exchange', exchangeGoogleOAuthCode);

export default router;
