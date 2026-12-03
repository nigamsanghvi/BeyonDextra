import Course from '../models/Course.js';
import express from 'express';
import {
  getCourses,
  getCourseById,
  getInstructorCourses,
  getCourseForManage,
  getCourseStudents,
  uploadCourseMedia,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getLessonQuiz,
  submitLessonQuiz,
  importYouTubeCourse,
  getLessonStudyPack,
} from '../controllers/courseController.js';
import {
  updateLessonProgress,
  getCourseProgress,
  saveLessonNote,
} from '../controllers/lessonController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/featured', async (req, res, next) => {
  try {
    const data = await Course.find({ isPublished: true })
      .select('title category description thumbnail level duration rating')
      .sort({ enrolledCount: -1 }).limit(6).lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.use(protect);

router.post('/import-youtube', importYouTubeCourse);
router.post('/upload-media', authorize('instructor', 'admin'), uploadCourseMedia);
router.get('/instructor/mine', authorize('instructor', 'admin'), getInstructorCourses);

router.route('/')
  .get(getCourses)
  .post(authorize('instructor', 'admin'), createCourse);

router.get('/:id/manage', authorize('instructor', 'admin'), getCourseForManage);
router.get('/:id/students', authorize('instructor', 'admin'), getCourseStudents);

router.route('/:id')
  .get(getCourseById)
  .put(authorize('instructor', 'admin'), updateCourse)
  .delete(authorize('instructor', 'admin'), deleteCourse);

router.post('/:id/enroll', enrollInCourse);

// Enrollment, Lesson Progress & Notes
router.route('/:courseId/progress')
  .get(getCourseProgress);

router.route('/:courseId/lessons/:lessonId/progress')
  .patch(updateLessonProgress);

router.route('/:courseId/lessons/:lessonId/note')
  .put(saveLessonNote);

// Lesson Quiz & Offline Study Pack
router.get('/:courseId/lessons/:lessonId/quiz', getLessonQuiz);
router.post('/:courseId/lessons/:lessonId/quiz/submit', submitLessonQuiz);
router.get('/:courseId/lessons/:lessonId/study-pack', getLessonStudyPack);

export default router;
