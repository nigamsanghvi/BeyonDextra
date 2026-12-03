import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import { rewardUserActivity } from '../utils/gamificationHelper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import {
  extractVideoIdFromUrl,
  fetchYouTubeVideoDetails,
  formatCourseTotalDuration,
  formatSecondsToDuration,
  parseDurationTextToSeconds,
} from '../utils/youtubeFetcher.js';
import { generateVideoLearningQuiz, toCourseQuizFormat, lessonQuizQuestions, shuffleOptions } from '../utils/youtubeQuizGenerator.js';
import { buildOfflineStudyPack } from '../utils/studyPackBuilder.js';

// Helper to sanitize quiz answers before sending to students
const sanitizeCourseForStudent = (courseDoc) => {
  const c = courseDoc.toObject ? courseDoc.toObject() : { ...courseDoc };
  if (Array.isArray(c.modules)) {
    c.modules = c.modules.map((mod) => ({
      ...mod,
      lessons: (mod.lessons || []).map((les) => {
        // Older seeds and imports stored a sample flower video as the interpreter track.
        if (les.sign_language_url === 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4') {
          les.sign_language_url = '';
          les.lesson_notes ||= les.transcript;
          les.transcript = '';
        }
        if (les.content_url === 'https://www.w3schools.com/html/mov_bbb.mp4') les.content_url = '';
        les.hasSignLanguage = Boolean(les.sign_language_url);
        les.hasTranscript = Boolean(les.transcript);
        if (!les.quiz) return les;
        return {
          ...les,
          quiz: {
            ...les.quiz,
            questions: (les.quiz.questions || []).map((q) => ({
              _id: q._id,
              question_text: q.question_text,
              question_type: q.question_type || 'multiple_choice',
              points: q.points || 1,
              options: (q.options || []).map((opt) => ({
                _id: opt._id,
                text: opt.text,
              })),
            })),
          },
        };
      }),
    }));
  }
  return c;
};

// Optional user lookup from Bearer token for public routes
const getOptionalUserId = async (req) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return null;
    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'beyondextra_super_secure_jwt_secret_key_2026');
    const u = await User.findById(decoded.id).select('_id');
    return u?._id || null;
  } catch {
    return null;
  }
};

// @desc    Get all courses with filtering, search, sorting & pagination
// @route   GET /api/courses
// @access  Public
export const getCourses = async (req, res, next) => {
  try {
    const { category, level, search, sort, includeDrafts, page = 1, limit = 20 } = req.query;

    const query = {};
    if (includeDrafts !== 'true') {
      query.isPublished = { $ne: false };
    }

    if (category && category !== 'All') {
      query.category = { $regex: new RegExp(category, 'i') };
    }

    if (level && level !== 'all') {
      query.level = level;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'rating') sortOption = { rating: -1 };
    if (sort === 'popular') sortOption = { enrolledCount: -1 };
    if (sort === 'newest') sortOption = { createdAt: -1 };

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const totalCourses = await Course.countDocuments(query);
    const courses = await Course.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: courses.length,
      total: totalCourses,
      page: pageNum,
      pages: Math.ceil(totalCourses / limitNum),
      data: courses.map(sanitizeCourseForStudent),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single course by ID
// @route   GET /api/courses/:id
// @access  Public
export const getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ success: false, message: `Course not found with id ${req.params.id}` });
    }

    res.status(200).json({
      success: true,
      data: sanitizeCourseForStudent(course),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Enroll current user in a course
// @route   POST /api/courses/:id/enroll
// @access  Private
export const enrollInCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let enrollment = await Enrollment.findOne({ user: req.user._id, course: course._id });
    if (!enrollment) {
      enrollment = await Enrollment.create({
        user: req.user._id,
        course: course._id,
        progress: 0,
        completedLessons: [],
        watchTimeSeconds: {},
      });
      await Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } });
    }

    res.status(200).json({
      success: true,
      message: 'Enrolled successfully',
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get quiz for a lesson (without exposing correct answers)
// @route   GET /api/courses/:courseId/lessons/:lessonId/quiz
// @access  Public (includes user attempt if authenticated)
export const getLessonQuiz = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let targetLesson = null;
    for (const mod of course.modules) {
      const found = mod.lessons.id(lessonId) || mod.lessons.find((l) => l._id.toString() === lessonId);
      if (found) {
        targetLesson = found;
        break;
      }
    }

    if (!targetLesson) {
      return res.status(404).json({ success: false, message: 'Lesson not found' });
    }

    const questions = lessonQuizQuestions(targetLesson);
    if (!questions.length) {
      return res.status(200).json({
        success: true,
        data: { quiz: null, attempt: null },
      });
    }

    const sanitizedQuiz = {
      id: targetLesson.quiz?._id?.toString() || lessonId,
      lesson_id: lessonId,
      title: targetLesson.quiz?.title || `${targetLesson.title} Quiz`,
      description: targetLesson.quiz?.description || 'Test your knowledge from this lesson.',
      passing_score: targetLesson.quiz?.passing_score || 70,
      questions: questions.map((q, qIdx) => ({
        id: q._id.toString(),
        question_text: q.question_text,
        question_type: q.question_type || 'multiple_choice',
        order_index: qIdx,
        points: q.points || 1,
        answers: shuffleOptions(q.options).map((opt, oIdx) => ({
          id: opt._id.toString(),
          answer_text: opt.text,
          order_index: oIdx,
        })),
      })),
    };

    let latestAttempt = null;
    let attemptHistory = [];
    const userId = await getOptionalUserId(req);
    if (userId) {
      const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
      if (enrollment && Array.isArray(enrollment.quizAttempts)) {
        const matching = enrollment.quizAttempts.filter((a) => a.lessonId === lessonId);
        attemptHistory = matching
          .slice()
          .reverse()
          .map((a) => ({
            id: a._id.toString(),
            quiz_id: sanitizedQuiz.id,
            score: a.score,
            max_score: a.maxScore,
            passed: a.passed,
            completed_at: a.completedAt,
          }));
        if (attemptHistory.length > 0) {
          latestAttempt = attemptHistory[0];
        }
      }
    }

    res.status(200).json({
      success: true,
      data: {
        quiz: sanitizedQuiz,
        attempt: latestAttempt,
        attempts: attemptHistory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit & grade lesson quiz
// @route   POST /api/courses/:courseId/lessons/:lessonId/quiz/submit
// @access  Private
export const submitLessonQuiz = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const { selected_answers } = req.body;

    if (!selected_answers || typeof selected_answers !== 'object') {
      return res.status(400).json({ success: false, message: 'Selected answers are required' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let targetLesson = null;
    for (const mod of course.modules) {
      const found = mod.lessons.id(lessonId) || mod.lessons.find((l) => l._id.toString() === lessonId);
      if (found) {
        targetLesson = found;
        break;
      }
    }

    const questions = targetLesson ? lessonQuizQuestions(targetLesson) : [];
    if (!questions.length) {
      return res.status(404).json({ success: false, message: 'Quiz not found for this lesson' });
    }

    let score = 0;
    let maxScore = 0;
    const feedback = [];

    for (const q of questions) {
      const qId = q._id.toString();
      const qType = q.question_type || 'multiple_choice';
      const pts = q.points || 1;
      maxScore += pts;
      const chosenRaw = selected_answers[qId];
      const correctOptions = q.options.filter((o) => o.is_correct).map((o) => o._id.toString());

      let isCorrect = false;
      if (qType === 'multiple_select') {
        const chosenArr = Array.isArray(chosenRaw)
          ? chosenRaw.map(String)
          : typeof chosenRaw === 'string' && chosenRaw
            ? chosenRaw.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        const chosenSet = new Set(chosenArr);
        isCorrect =
          correctOptions.length > 0 &&
          chosenSet.size === correctOptions.length &&
          correctOptions.every((id) => chosenSet.has(id));
      } else {
        const chosenId = Array.isArray(chosenRaw) ? String(chosenRaw[0] || '') : String(chosenRaw || '');
        isCorrect = correctOptions.includes(chosenId);
      }

      if (isCorrect) score += pts;

      feedback.push({
        questionId: qId,
        isCorrect,
        correctAnswerId: correctOptions[0] || null,
        correctAnswerIds: correctOptions,
        explanation: q.explanation || '',
      });
    }

    const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passingScore = targetLesson.quiz?.passing_score || 70;
    const passed = percent >= passingScore;

    let enrollment = await Enrollment.findOne({ user: req.user._id, course: courseId });
    let isNewEnrollment = false;

    if (!enrollment) {
      enrollment = new Enrollment({
        user: req.user._id,
        course: courseId,
        completedLessons: [],
        watchTimeSeconds: {},
        quizAttempts: [],
      });
      isNewEnrollment = true;
    }

    const alreadyPassedQuiz = (enrollment.quizAttempts || []).some((a) => a.lessonId === lessonId && a.passed);

    const newAttempt = {
      lessonId,
      score,
      maxScore,
      passed,
      answers: selected_answers,
      completedAt: new Date(),
    };
    enrollment.quizAttempts.push(newAttempt);
    enrollment.lastAccessedLessonId = lessonId;
    enrollment.lastAccessedAt = new Date();

    const totalLessons = course.modules.reduce((acc, mod) => acc + mod.lessons.length, 0);
    let xpDelta = 0;
    let lessonsDelta = 0;
    let quizzesDelta = 0;
    const unlockBadgeIds = [];

    if (passed) {
      if (!alreadyPassedQuiz) {
        xpDelta += 75;
        quizzesDelta = 1;
      }
      if (!enrollment.completedLessons.includes(lessonId)) {
        enrollment.completedLessons.push(lessonId);
        lessonsDelta = 1;
        xpDelta += 50;
      }
      if (percent === 100) {
        unlockBadgeIds.push('b6');
      }
      if (totalLessons > 0) {
        enrollment.progress = Math.min(100, Math.round((enrollment.completedLessons.length / totalLessons) * 100));
        if (enrollment.progress === 100 && !enrollment.completedAt) {
          enrollment.completedAt = new Date();
          xpDelta += 200;
          unlockBadgeIds.push('b4');
        }
      }
    }

    await enrollment.save();

    if (isNewEnrollment) {
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    }

    if (xpDelta > 0 || lessonsDelta > 0 || quizzesDelta > 0 || unlockBadgeIds.length > 0) {
      await rewardUserActivity(req.user._id, {
        xpDelta,
        lessonsDelta,
        quizzesDelta,
        unlockBadgeIds,
      });
    }

    const savedAttempt = enrollment.quizAttempts[enrollment.quizAttempts.length - 1];
    const attemptsHistory = enrollment.quizAttempts
      .filter((a) => a.lessonId === lessonId)
      .slice()
      .reverse()
      .map((a) => ({
        id: a._id.toString(),
        quiz_id: targetLesson.quiz?._id?.toString() || lessonId,
        score: a.score,
        max_score: a.maxScore,
        passed: a.passed,
        completed_at: a.completedAt,
      }));

    res.status(200).json({
      success: true,
      data: {
        score,
        maxScore,
        percentage: percent,
        passed,
        xpAwarded: xpDelta,
        alreadyPassedBefore: alreadyPassedQuiz,
        feedback,
        attempt: {
          id: savedAttempt._id.toString(),
          quiz_id: targetLesson.quiz?._id?.toString() || lessonId,
          score,
          max_score: maxScore,
          passed,
          completed_at: savedAttempt.completedAt,
        },
        attempts: attemptsHistory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new course
// @route   POST /api/courses
// @access  Private (Instructor / Admin)
export const createCourse = async (req, res, next) => {
  try {
    const courseData = {
      ...req.body,
      instructor: req.user._id,
      instructorName: req.body.instructorName || req.user.name,
    };

    const course = await Course.create(courseData);

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update course by ID
// @route   PUT /api/courses/:id
// @access  Private (Instructor / Admin)
export const updateCourse = async (req, res, next) => {
  try {
    let course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ success: false, message: `Course not found with id ${req.params.id}` });
    }

    if (course.instructor && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this course' });
    }

    course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete course by ID
// @route   DELETE /api/courses/:id
// @access  Private (Admin / Instructor owner)
export const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ success: false, message: `Course not found with id ${req.params.id}` });
    }

    if (course.instructor && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this course' });
    }

    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get courses managed by current instructor (or all courses for admin) with student metrics
// @route   GET /api/courses/instructor/mine
// @access  Private (Instructor / Admin)
export const getInstructorCourses = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const courses = await Course.find(query).sort({ updatedAt: -1 });
    const courseIds = courses.map((c) => c._id);
    const enrollments = await Enrollment.find({ course: { $in: courseIds } }).select('course progress completedAt');

    const statsByCourse = new Map();
    for (const enr of enrollments) {
      const cid = enr.course.toString();
      const entry = statsByCourse.get(cid) || { count: 0, sumProgress: 0, completed: 0 };
      entry.count += 1;
      entry.sumProgress += enr.progress || 0;
      if (enr.progress === 100 || enr.completedAt) entry.completed += 1;
      statsByCourse.set(cid, entry);
    }

    const data = courses.map((c) => {
      const st = statsByCourse.get(c._id.toString()) || { count: 0, sumProgress: 0, completed: 0 };
      return {
        ...c.toObject(),
        actualStudents: st.count,
        avgProgress: st.count > 0 ? Math.round(st.sumProgress / st.count) : 0,
        completedStudents: st.completed,
      };
    });

    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get full unsanitized course for Instructor/Admin editing
// @route   GET /api/courses/:id/manage
// @access  Private (Instructor owner / Admin)
export const getCourseForManage = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    if (course.instructor && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this course' });
    }
    res.status(200).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

// @desc    Get enrolled students and progress for a specific course
// @route   GET /api/courses/:id/students
// @access  Private (Instructor owner / Admin)
export const getCourseStudents = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).select('title instructor modules');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    if (course.instructor && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view enrolled students' });
    }

    const totalLessons = (course.modules || []).reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
    const enrollments = await Enrollment.find({ course: course._id })
      .populate('user', 'name email avatar role xp level')
      .sort({ updatedAt: -1 });

    const students = enrollments
      .filter((e) => e.user)
      .map((e) => ({
        enrollmentId: e._id,
        userId: e.user._id,
        name: e.user.name,
        email: e.user.email,
        avatar: e.user.avatar,
        progress: e.progress || 0,
        completedLessonsCount: (e.completedLessons || []).length,
        totalLessonsCount: totalLessons,
        quizAttemptsCount: (e.quizAttempts || []).length,
        passedQuizzesCount: (e.quizAttempts || []).filter((a) => a.passed).length,
        lastAccessedAt: e.lastAccessedAt || e.updatedAt,
        completedAt: e.completedAt,
      }));

    res.status(200).json({
      success: true,
      courseTitle: course.title,
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload sign language video, lesson video, or document resource (base64 payload)
// @route   POST /api/courses/upload-media
// @access  Private (Instructor / Admin)
export const uploadCourseMedia = async (req, res, next) => {
  try {
    const { filename, dataBase64 } = req.body || {};
    if (!filename || !dataBase64) {
      return res.status(400).json({ success: false, message: 'Filename and file content are required' });
    }

    const ext = path.extname(filename).toLowerCase();
    const allowedExts = new Set(['.mp4', '.webm', '.ogg', '.mov', '.pdf', '.txt', '.md', '.png', '.jpg', '.jpeg', '.webp']);
    if (!allowedExts.has(ext)) {
      return res.status(400).json({ success: false, message: `Unsupported file extension ${ext}` });
    }

    const base64Clean = String(dataBase64).replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length > 20 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'File exceeds 20MB upload limit' });
    }

    const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const baseName = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40) || 'media';
    const finalName = `${Date.now()}-${baseName}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, finalName), buffer);

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        filename: finalName,
        url: `/uploads/${finalName}`,
        size: buffer.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Import or open a live YouTube playlist as a full tracked MongoDB Course (chapter-wise + exact durations)
// @route   POST /api/courses/import-youtube
// @access  Public (returns existing or creates MongoDB Course from YouTube playlist)
export const importYouTubeCourse = async (req, res, next) => {
  try {
    const { title, description, thumbnail, channelTitle, videos = [], category } = req.body || {};
    if (!title || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ success: false, message: 'Course title and videos are required' });
    }

    // Reuse existing course unless it's a legacy placeholder import ('Module 1: Course Video Lessons' with fixed 15 min)
    const existing = await Course.findOne({ title: title.trim() });
    const isLegacyPlaceholder =
      existing &&
      existing.modules?.length === 1 &&
      existing.modules[0]?.title === 'Module 1: Course Video Lessons' &&
      existing.modules[0]?.lessons?.every((l) => l.duration === '15 min');

    if (existing && !isLegacyPlaceholder) {
      return res.status(200).json({ success: true, data: sanitizeCourseForStudent(existing) });
    }

    const sliceVideos = videos.slice(0, 12);
    const detailsList = await Promise.all(
      sliceVideos.map((v) => fetchYouTubeVideoDetails(v.videoId).catch(() => null))
    );

    const modules = [];
    let totalDurationSeconds = 0;
    const flatLessons = [];

    for (let idx = 0; idx < sliceVideos.length; idx++) {
      const v = sliceVideos[idx];
      const det = detailsList[idx];
      if (det && det.isAvailable === false) continue;
      const vidSec = det?.lengthSeconds || Number(v.durationSeconds) || parseDurationTextToSeconds(v.duration) || 0;
      totalDurationSeconds += vidSec;
      const chapters = Array.isArray(det?.chapters) && det.chapters.length >= 2
        ? det.chapters
        : Array.isArray(v.chapters) && v.chapters.length >= 2
        ? v.chapters
        : [];

      if (chapters.length >= 2) {
        // Chapter-wise module for a multi-chapter YouTube video
        const chapterSlice = chapters.slice(0, 15);
        const chapterLessons = await Promise.all(
          chapterSlice.map(async (ch, cIdx) => {
            const chSec = Number(ch.durationSeconds) || Math.max(60, (ch.endSeconds || 0) - (ch.startSeconds || 0));
            const quizQuestions = await generateVideoLearningQuiz({
              videoId: v.videoId,
              videoTitle: v.title,
              videoDescription: det?.shortDescription || v.description || '',
              chapterTitle: ch.title,
              startSeconds: ch.startSeconds || 0,
              endSeconds: ch.endSeconds || 0,
              videoDetails: det,
              count: 10,
            });
            const chapterTranscript =
              Array.isArray(det?.transcriptSegments) && det.transcriptSegments.length > 0
                ? det.transcriptSegments
                    .filter((s) => s.start >= (ch.startSeconds || 0) && s.start <= (ch.endSeconds || 999999))
                    .map((s) => s.text)
                    .join(' ')
                : '';

            return {
              title: ch.title,
              type: 'video',
              duration: ch.duration || formatSecondsToDuration(chSec) || '5 min',
              duration_minutes: Math.max(1, Math.round(chSec / 60)),
              content_url: `https://www.youtube.com/watch?v=${v.videoId}&t=${ch.startSeconds || 0}s&end=${ch.endSeconds || 0}`,
              lesson_notes: `Chapter ${cIdx + 1} of "${v.title}" (${formatSecondsToDuration(ch.startSeconds || 0)} – ${formatSecondsToDuration(ch.endSeconds || 0)}). ${det?.shortDescription?.slice(0, 260) || v.description || ''}`,
              transcript: chapterTranscript,
              hasTranscript: Boolean(chapterTranscript),
              hasSignLanguage: false,
              hasAudioDescription: false,
              order: cIdx + 1,
              resources: [
                {
                  title: `${ch.title} — Chapter Notes`,
                  type: 'guide',
                  description: `Timestamped segment from ${v.title}`,
                  content: `Video: https://www.youtube.com/watch?v=${v.videoId}&t=${ch.startSeconds || 0}s\nChapter: ${ch.title}\nDuration: ${ch.duration || formatSecondsToDuration(chSec)}`,
                },
              ],
              quiz: toCourseQuizFormat(`${ch.title.slice(0, 42)} Quiz`, quizQuestions),
            };
          })
        );

        modules.push({
          title: `Chapter ${modules.length + 1}: ${v.title}`,
          order: modules.length + 1,
          lessons: chapterLessons,
        });
      } else {
        const quizQuestions = await generateVideoLearningQuiz({
          videoId: v.videoId,
          videoTitle: v.title,
          videoDescription: det?.shortDescription || v.description || '',
          videoDetails: det,
          count: 10,
        });
        const durStr =
          (vidSec > 0 ? formatSecondsToDuration(vidSec) : v.duration) || '10 min';
        const durMin = vidSec > 0 ? Math.max(1, Math.round(vidSec / 60)) : 10;

        flatLessons.push({
          title: v.title || `Lesson ${idx + 1}`,
          type: 'video',
          duration: durStr,
          duration_minutes: durMin,
          content_url: `https://www.youtube.com/watch?v=${v.videoId}`,
          lesson_notes: det?.shortDescription || v.description || `YouTube video lesson: ${v.title} by ${v.channelTitle || channelTitle || 'YouTube Educator'}.`,
          transcript: det?.transcript || '',
          hasTranscript: Boolean(det?.transcript),
          hasSignLanguage: false,
          hasAudioDescription: false,
          order: flatLessons.length + 1,
          resources: [
            {
              title: `${v.title} — Study Guide`,
              type: 'guide',
              description: `Reference notes for ${v.title}`,
              content: `Video URL: https://www.youtube.com/watch?v=${v.videoId}\nChannel: ${v.channelTitle || channelTitle || 'YouTube'}\nDuration: ${durStr}\nSummary: ${det?.shortDescription?.slice(0, 400) || v.description || v.title}`,
            },
          ],
          quiz: toCourseQuizFormat(`${v.title.slice(0, 40)} Knowledge Check`, quizQuestions),
        });
      }
    }

    // Group flat playlist lessons into clean chapter-style modules (4 lessons per module when > 5 lessons)
    if (flatLessons.length > 0) {
      if (flatLessons.length <= 5 && modules.length === 0) {
        modules.push({
          title: 'Chapter 1: Core Video Lessons',
          order: 1,
          lessons: flatLessons,
        });
      } else {
        const chunkSize = 4;
        for (let i = 0; i < flatLessons.length; i += chunkSize) {
          const chunk = flatLessons.slice(i, i + chunkSize).map((l, k) => ({ ...l, order: k + 1 }));
          const modNum = modules.length + 1;
          modules.push({
            title: `Chapter ${modNum}: Lessons ${i + 1}–${i + chunk.length}`,
            order: modNum,
            lessons: chunk,
          });
        }
      }
    }

    const totalLessonsCount = modules.reduce((s, m) => s + m.lessons.length, 0);
    if (totalLessonsCount === 0) {
      return res.status(400).json({ success: false, message: 'No playable YouTube videos found in this playlist' });
    }
    const computedDuration =
      totalDurationSeconds > 0
        ? formatCourseTotalDuration(totalDurationSeconds)
        : `${Math.max(1, totalLessonsCount)} lessons`;
    const computedHours =
      totalDurationSeconds > 0
        ? Math.max(0.2, Math.round((totalDurationSeconds / 3600) * 10) / 10)
        : Math.max(1, Math.round(totalLessonsCount * 0.25));

    if (existing && isLegacyPlaceholder) {
      existing.description = description || existing.description;
      existing.duration = computedDuration;
      existing.duration_hours = computedHours;
      existing.modules = modules;
      await existing.save();
      return res.status(200).json({ success: true, data: sanitizeCourseForStudent(existing) });
    }

    const course = await Course.create({
      title: title.trim(),
      description: description || `Real YouTube course by ${channelTitle || 'YouTube Educator'}.`,
      instructorName: channelTitle || 'YouTube Educator',
      thumbnail: thumbnail || videos[0]?.thumbnail,
      duration: computedDuration,
      duration_hours: computedHours,
      level: 'beginner',
      category: category || 'YouTube Courses',
      rating: 4.9,
      enrolledCount: 1,
      accessibilityFeatures: ['YouTube Video', 'Exact Duration', 'Chapter-wise Quizzes'],
      modules,
    });

    res.status(201).json({ success: true, data: sanitizeCourseForStudent(course) });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate offline study pack (.html/.txt) + live YouTube transcript for a lesson
// @route   GET /api/courses/:courseId/lessons/:lessonId/study-pack
// @access  Private
export const getLessonStudyPack = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let foundLesson = null;
    let foundModule = null;
    for (const mod of course.modules || []) {
      const les = mod.lessons.id(lessonId);
      if (les) {
        foundLesson = les;
        foundModule = mod;
        break;
      }
    }

    if (!foundLesson) {
      return res.status(404).json({ success: false, message: 'Lesson not found' });
    }

    const videoId = extractVideoIdFromUrl(foundLesson.content_url);
    let details = null;
    if (videoId) {
      details = await fetchYouTubeVideoDetails(videoId).catch(() => null);
    }

    // Check if lesson is a chapter slice (&t=...&end=...)
    let startSeconds = 0;
    let endSeconds = 0;
    if (foundLesson.content_url) {
      try {
        const parsed = new URL(foundLesson.content_url, 'https://youtube.com');
        startSeconds = Number((parsed.searchParams.get('t') || '0').replace(/s$/i, '')) || 0;
        endSeconds = Number((parsed.searchParams.get('end') || '0').replace(/s$/i, '')) || 0;
      } catch {
        // ignore
      }
    }

    let segments = details?.transcriptSegments || [];
    if (endSeconds > startSeconds && segments.length > 0) {
      const sliced = segments.filter((s) => s.start >= Math.max(0, startSeconds - 3) && s.start <= endSeconds + 3);
      if (sliced.length > 0) segments = sliced;
    }

    const transcript =
      segments.length > 0
        ? segments.map((s) => s.text).join(' ')
        : foundLesson.transcript || details?.transcript || '';

    const chapters =
      endSeconds > startSeconds
        ? [
            {
              title: foundLesson.title,
              startSeconds,
              endSeconds,
              duration: foundLesson.duration || formatSecondsToDuration(endSeconds - startSeconds),
            },
          ]
        : details?.chapters || [];

    const pack = buildOfflineStudyPack({
      courseTitle: course.title,
      moduleTitle: foundModule?.title || '',
      lessonTitle: foundLesson.title,
      instructorName: course.instructorName || details?.author || 'BeyonDextra Instructor',
      duration: foundLesson.duration || details?.duration || `${foundLesson.duration_minutes || 10} min`,
      videoUrl: foundLesson.content_url || '',
      lessonNotes: foundLesson.lesson_notes || details?.shortDescription || '',
      transcript,
      transcriptSegments: segments,
      chapters,
      resources: foundLesson.resources || [],
      quiz: { questions: lessonQuizQuestions(foundLesson).map(q => ({ question_text: q.question_text, explanation: q.explanation, options: shuffleOptions(q.options) })) },
    });

    res.status(200).json({ success: true, data: pack });
  } catch (error) {
    next(error);
  }
};
