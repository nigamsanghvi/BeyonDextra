import express from 'express';
import {
  getPlatformStats,
  getLanguages,
  getTestimonials,
  getSiteContentByKey,
  getKnowledgeArticles,
  getEvents,
  toggleEventRsvp,
  searchYoutubePlaylists,
  getYoutubeSuggestions,
  generateYoutubeQuiz,
  recordYoutubeLearningXp,
  submitSupportRequest,
} from '../controllers/platformController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', getPlatformStats);
router.get('/languages', getLanguages);
router.get('/testimonials', getTestimonials);
router.get('/content/:key', getSiteContentByKey);
router.get('/knowledge', getKnowledgeArticles);
router.get('/events', getEvents);
router.post('/events/:id/rsvp', protect, toggleEventRsvp);

router.get('/youtube/search', protect, searchYoutubePlaylists);
router.get('/youtube/suggestions', getYoutubeSuggestions);
router.post('/youtube/quiz', protect, generateYoutubeQuiz);
router.post('/youtube/progress', protect, recordYoutubeLearningXp);

router.post('/contact', submitSupportRequest);

export default router;
