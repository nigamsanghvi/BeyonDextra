import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi, lessonProgressApi } from '@/services/api';

export interface LessonResource {
  _id?: string;
  title: string;
  type: 'pdf' | 'guide' | 'code' | 'checklist';
  description?: string;
  content?: string;
  url?: string;
}

export interface LessonNote {
  lessonId: string;
  content: string;
  bookmarked: boolean;
  assignmentSubmission?: string;
  updatedAt?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description?: string | null;
  content_url: string | null;
  sign_language_url?: string | null;
  content_type?: string | null;
  duration?: string;
  duration_minutes?: number | null;
  order_index?: number;
  transcript: string | null;
  lesson_notes?: string;
  textContent?: string | null;
  assignmentPrompt?: string | null;
  hasTranscript?: boolean;
  hasSignLanguage?: boolean;
  hasAudioDescription?: boolean;
  resources?: LessonResource[];
}

export interface Module {
  id: string;
  title: string;
  description?: string | null;
  order_index?: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  difficulty?: string | null;
  duration?: string;
  duration_hours?: number | null;
  category?: string;
  instructorName?: string;
  rating?: number;
  enrolledCount?: number;
  accessibilityFeatures?: string[];
  is_published?: boolean | null;
  modules: Module[];
}

interface LessonProgress {
  lesson_id: string;
  completed: boolean;
  watch_time_seconds: number | null;
}

interface Enrollment {
  id: string;
  course_id: string;
  progress_percent: number | null;
  enrolled_at: string;
  completed_at: string | null;
}

export function useCourseData(courseId: string | undefined) {
  const { user, refreshProfile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [lessonProgress, setLessonProgress] = useState<Map<string, LessonProgress>>(new Map());
  const [notesMap, setNotesMap] = useState<Map<string, LessonNote>>(new Map());
  const [lastAccessedLessonId, setLastAccessedLessonId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastWatchSentRef = useRef<number>(0);

  const fetchCourseData = async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);

    try {
      const res = await coursesApi.getById(courseId);
      if (res.success && res.data) {
        const c = res.data;
        const normalizedModules: Module[] = (c.modules || []).map((m: any, mIdx: number) => ({
          id: m._id || `m-${mIdx}`,
          title: m.title,
          description: m.description,
          order_index: m.order || mIdx,
          lessons: (m.lessons || []).map((l: any, lIdx: number) => ({
            id: l._id || `l-${lIdx}`,
            title: l.title,
            description: l.transcript,
            content_url: l.content_url,
            sign_language_url: l.sign_language_url,
            content_type: l.type || 'video',
            duration: l.duration || `${l.duration_minutes || 10} min`,
            duration_minutes: l.duration_minutes || 10,
            order_index: l.order || lIdx,
            transcript: l.transcript,
            lesson_notes: l.lesson_notes,
            textContent: l.textContent || '',
            assignmentPrompt: l.assignmentPrompt || '',
            hasTranscript: l.hasTranscript,
            hasSignLanguage: l.hasSignLanguage,
            hasAudioDescription: l.hasAudioDescription,
            resources: l.resources || [],
          })),
        }));

        const totalMinutes = normalizedModules.reduce(
          (sum, mod) => sum + mod.lessons.reduce((ls, l) => ls + (l.duration_minutes || 10), 0),
          0
        );

        setCourse({
          id: c._id || courseId,
          title: c.title,
          description: c.description,
          thumbnail_url: c.thumbnail,
          difficulty: c.level,
          duration: c.duration,
          duration_hours: c.duration_hours || Math.max(1, Math.round((totalMinutes / 60) * 10) / 10),
          category: c.category,
          instructorName: c.instructorName,
          rating: c.rating,
          enrolledCount: c.enrolledCount,
          accessibilityFeatures: c.accessibilityFeatures,
          is_published: c.isPublished !== false,
          modules: normalizedModules,
        });

        if (user) {
          try {
            const progRes = await lessonProgressApi.getProgress(courseId);
            if (progRes.success && progRes.data) {
              const pData = progRes.data;
              const pMap = new Map<string, LessonProgress>();
              const watchObj = pData.watchTimeSeconds || {};

              Object.keys(watchObj).forEach((lid) => {
                pMap.set(lid, {
                  lesson_id: lid,
                  completed: (pData.completedLessons || []).includes(lid),
                  watch_time_seconds: watchObj[lid] || 0,
                });
              });

              (pData.completedLessons || []).forEach((lid: string) => {
                if (!pMap.has(lid)) {
                  pMap.set(lid, {
                    lesson_id: lid,
                    completed: true,
                    watch_time_seconds: watchObj[lid] || 0,
                  });
                }
              });

              setLessonProgress(pMap);

              const nMap = new Map<string, LessonNote>();
              (pData.notes || []).forEach((n: any) => {
                if (n?.lessonId) {
                  nMap.set(n.lessonId, {
                    lessonId: n.lessonId,
                    content: n.content || '',
                    bookmarked: Boolean(n.bookmarked),
                    assignmentSubmission: n.assignmentSubmission || '',
                    updatedAt: n.updatedAt,
                  });
                }
              });
              setNotesMap(nMap);
              setLastAccessedLessonId(pData.lastAccessedLessonId || null);

              if (progRes.enrolled !== false && pData._id) {
                setEnrollment({
                  id: pData._id,
                  course_id: courseId,
                  progress_percent: pData.progress || 0,
                  enrolled_at: pData.createdAt || new Date().toISOString(),
                  completed_at: pData.completedAt || null,
                });
              } else {
                setEnrollment(null);
              }
            }
          } catch {
            setEnrollment(null);
          }
        } else {
          setEnrollment(null);
          setLessonProgress(new Map());
        }
      }
    } catch (err: any) {
      console.error('Error fetching course data:', err);
      setError(err.message || 'Failed to load course data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      fetchCourseData();
    }
  }, [courseId, user?.id]);

  const enrollInCourse = async () => {
    if (!user || !courseId) return { error: 'Please sign in to enroll in courses' };

    try {
      const res = await coursesApi.enroll(courseId);
      const enr = res.data;
      setEnrollment({
        id: enr?._id || 'enr-' + Date.now(),
        course_id: courseId,
        progress_percent: enr?.progress || 0,
        enrolled_at: enr?.createdAt || new Date().toISOString(),
        completed_at: enr?.completedAt || null,
      });
      setCourse((prev) =>
        prev ? { ...prev, enrolledCount: (prev.enrolledCount || 0) + 1 } : prev
      );
      return { error: null };
    } catch (err: any) {
      return { error: err.message || 'Failed to enroll in course' };
    }
  };

  const markLessonComplete = async (lessonId: string) => {
    if (!user || !courseId) return { error: 'Please sign in to save your progress' };

    try {
      const res = await lessonProgressApi.updateProgress(courseId, lessonId, { completed: true });

      setLessonProgress((prev) => {
        const newMap = new Map(prev);
        newMap.set(lessonId, {
          lesson_id: lessonId,
          completed: true,
          watch_time_seconds: prev.get(lessonId)?.watch_time_seconds || 0,
        });
        return newMap;
      });

      if (res.data) {
        setEnrollment({
          id: res.data._id || enrollment?.id || 'enr-1',
          course_id: courseId,
          progress_percent: res.data.progress ?? 0,
          enrolled_at: res.data.createdAt || enrollment?.enrolled_at || new Date().toISOString(),
          completed_at: res.data.completedAt || null,
        });
      }

      if (res.xpAwarded && res.xpAwarded > 0) {
        refreshProfile().catch(() => {});
      }

      return { error: null, xpAwarded: res.xpAwarded || 0 };
    } catch (err: any) {
      console.error('Error marking lesson complete:', err);
      return { error: err.message || 'Failed to update progress' };
    }
  };

  const updateWatchTime = async (lessonId: string, seconds: number) => {
    if (!user || !courseId || seconds <= 0) return;
    const now = Date.now();
    if (now - lastWatchSentRef.current < 8000) return;
    lastWatchSentRef.current = now;

    try {
      await lessonProgressApi.updateProgress(courseId, lessonId, { watchTimeSeconds: seconds });
    } catch {
      // ignore transient watch time sync failures
    }
  };

  const getCompletedLessonsCount = () => {
    return Array.from(lessonProgress.values()).filter((p) => p.completed).length;
  };

  const getTotalLessonsCount = () => {
    return course?.modules.reduce((sum, m) => sum + m.lessons.length, 0) || 0;
  };

  const saveLessonNote = async (
    lessonId: string,
    payload: { content?: string; bookmarked?: boolean; assignmentSubmission?: string }
  ) => {
    if (!user || !courseId) return { error: 'Please sign in to save notes or bookmarks' };
    try {
      const res = await lessonProgressApi.saveNote(courseId, lessonId, payload);
      if (res.success && res.data) {
        setNotesMap((prev) => {
          const next = new Map(prev);
          next.set(lessonId, {
            lessonId,
            content: res.data.content || '',
            bookmarked: Boolean(res.data.bookmarked),
            assignmentSubmission: res.data.assignmentSubmission || '',
            updatedAt: res.data.updatedAt,
          });
          return next;
        });
      }
      return { error: null };
    } catch (err: any) {
      return { error: err.message || 'Failed to save note' };
    }
  };

  return {
    course,
    enrollment,
    lessonProgress,
    notesMap,
    lastAccessedLessonId,
    loading,
    error,
    enrollInCourse,
    markLessonComplete,
    updateWatchTime,
    saveLessonNote,
    getCompletedLessonsCount,
    getTotalLessonsCount,
    refetch: fetchCourseData,
  };
}
