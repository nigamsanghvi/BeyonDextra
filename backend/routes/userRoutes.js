import express from 'express';
import {
  getUserProfile,
  getUserEnrollments,
  updateUserProfile,
  updateAccessibilitySettings,
  getLeaderboard,
  getGamificationData,
  redeemReward,
  getDashboardInsights,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

router.get('/enrollments', protect, getUserEnrollments);
router.get('/dashboard-insights', protect, getDashboardInsights);

router.route('/accessibility')
  .patch(protect, updateAccessibilitySettings);

router.get('/leaderboard', getLeaderboard);
router.get('/gamification', protect, getGamificationData);
router.post('/rewards/redeem', protect, redeemReward);

export default router;
