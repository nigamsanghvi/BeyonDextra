import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import { rewardUserActivity } from '../utils/gamificationHelper.js';

// @desc    Update progress for a specific lesson (watch time / completion)
// @route   PATCH /api/courses/:courseId/lessons/:lessonId/progress
// @access  Private
export const updateLessonProgress = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const { watchTimeSeconds, completed } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    if (lessonId !== 'initial' && !course.modules.some((module) => module.lessons.id(lessonId))) {
      return res.status(404).json({ success: false, message: 'Lesson not found in this course' });
    }
    if ((watchTimeSeconds !== undefined && (!Number.isFinite(watchTimeSeconds) || watchTimeSeconds < 0)) ||
        (completed !== undefined && typeof completed !== 'boolean')) {
      return res.status(400).json({ success: false, message: 'Invalid watch time or completion status' });
    }

    const totalLessons = course.modules.reduce((acc, mod) => acc + mod.lessons.length, 0);

    let enrollment = await Enrollment.findOne({ user: req.user._id, course: courseId });
    let isNewEnrollment = false;

    if (!enrollment) {
      enrollment = new Enrollment({
        user: req.user._id,
        course: courseId,
        completedLessons: [],
        watchTimeSeconds: {},
      });
      isNewEnrollment = true;
    }

    if (watchTimeSeconds !== undefined && lessonId !== 'initial') {
      enrollment.watchTimeSeconds.set(lessonId, watchTimeSeconds);
    }

    let xpAwarded = 0;
    let newlyCompletedLesson = false;

    if (completed && lessonId !== 'initial' && !enrollment.completedLessons.includes(lessonId)) {
      enrollment.completedLessons.push(lessonId);
      newlyCompletedLesson = true;
      xpAwarded += 50;
    }

    const unlockBadgeIds = [];
    if (totalLessons > 0) {
      enrollment.progress = Math.min(100, Math.round((enrollment.completedLessons.length / totalLessons) * 100));
      if (enrollment.completedLessons.length === totalLessons && !enrollment.completedAt) {
        enrollment.completedAt = new Date();
        xpAwarded += 200;
        unlockBadgeIds.push('b4');
      }
    }

    await enrollment.save();

    if (isNewEnrollment) {
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    }

    if (newlyCompletedLesson || xpAwarded > 0) {
      await rewardUserActivity(req.user._id, {
        xpDelta: xpAwarded,
        lessonsDelta: newlyCompletedLesson ? 1 : 0,
        unlockBadgeIds,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Lesson progress updated',
      xpAwarded,
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get enrollment & progress for a course
// @route   GET /api/courses/:courseId/progress
// @access  Private
export const getCourseProgress = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const enrollment = await Enrollment.findOne({ user: req.user._id, course: courseId });

    if (!enrollment) {
      return res.status(200).json({
        success: true,
        enrolled: false,
        data: {
          progress: 0,
          completedLessons: [],
          watchTimeSeconds: {},
          quizAttempts: [],
        },
      });
    }

    res.status(200).json({
      success: true,
      enrolled: true,
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
};
