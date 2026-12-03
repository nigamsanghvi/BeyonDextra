import express from 'express';
import {
  getThreads,
  getCommunityStats,
  getThreadById,
  createThread,
  addReply,
  toggleLikeThread,
  toggleSolveThread,
  updateThread,
  deleteThread,
  reportThread,
  getReportedThreads,
  moderateThread,
} from '../controllers/communityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/stats', getCommunityStats);
router.get('/moderation/reported', protect, authorize('admin', 'instructor'), getReportedThreads);

router.route('/')
  .get(getThreads)
  .post(protect, createThread);

router.route('/:id')
  .get(getThreadById)
  .put(protect, updateThread)
  .delete(protect, deleteThread);

router.post('/:id/reply', protect, addReply);
router.post('/:id/like', protect, toggleLikeThread);
router.post('/:id/report', protect, reportThread);
router.patch('/:id/solve', protect, toggleSolveThread);
router.patch('/:id/moderate', protect, authorize('admin', 'instructor'), moderateThread);

export default router;
