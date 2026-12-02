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
} from '../controllers/communityController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', getCommunityStats);

router.route('/')
  .get(getThreads)
  .post(protect, createThread);

router.route('/:id')
  .get(getThreadById)
  .put(protect, updateThread)
  .delete(protect, deleteThread);

router.post('/:id/reply', protect, addReply);
router.post('/:id/like', protect, toggleLikeThread);
router.patch('/:id/solve', protect, toggleSolveThread);

export default router;
