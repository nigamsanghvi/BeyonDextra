import express from 'express';
import {
  getConversations,
  createConversation,
  getConversationById,
  deleteConversation,
  sendChatMessage,
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/conversations')
  .get(getConversations)
  .post(createConversation);

router.route('/conversations/:id')
  .get(getConversationById)
  .delete(deleteConversation);

router.post('/conversations/:id/messages', sendChatMessage);

export default router;
