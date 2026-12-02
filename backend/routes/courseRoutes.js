import express from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getLessonQuiz,
  submitLessonQuiz,
  importYouTubeCourse,
} from '../controllers/courseController.js';
import {
  updateLessonProgress,
  getCourseProgress,
} from '../controllers/lessonController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getCourses)
  .post(protect, authorize('instructor', 'admin'), createCourse);

router.route('/:id')
  .get(getCourseById)
  .put(protect, authorize('instructor', 'admin'), updateCourse)
  .delete(protect, authorize('instructor', 'admin'), deleteCourse);

router.post('/import-youtube', importYouTubeCourse);
router.post('/:id/enroll', protect, enrollInCourse);

// Enrollment & Lesson Progress
router.route('/:courseId/progress')
  .get(protect, getCourseProgress);

router.route('/:courseId/lessons/:lessonId/progress')
  .patch(protect, updateLessonProgress);

// Lesson Quiz
router.get('/:courseId/lessons/:lessonId/quiz', getLessonQuiz);
router.post('/:courseId/lessons/:lessonId/quiz/submit', protect, submitLessonQuiz);

export default router;
