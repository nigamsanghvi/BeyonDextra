import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { quizApi } from '@/services/api';

interface Answer {
  id: string;
  answer_text: string;
  order_index: number;
}

interface Question {
  id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'multiple_select' | 'true_false' | string;
  order_index: number;
  points: number;
  answers: Answer[];
}

interface Quiz {
  id: string;
  lesson_id: string;
  title: string;
  description: string | null;
  passing_score: number;
  questions: Question[];
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  score: number;
  max_score: number;
  passed: boolean;
  completed_at: string | null;
}

export interface SelectedAnswers {
  [questionId: string]: string | string[];
}

export function useQuiz(courseId: string | undefined, lessonId: string | undefined) {
  const { user, refreshProfile } = useAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<SelectedAnswers>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQuizData = async () => {
    if (!courseId || !lessonId) return;

    setLoading(true);
    setError(null);

    try {
      const res = await quizApi.getLessonQuiz(courseId, lessonId);
      if (res.success && res.data) {
        setQuiz(res.data.quiz || null);
        setAttempt(res.data.attempt || null);
        setAttempts(res.data.attempts || (res.data.attempt ? [res.data.attempt] : []));
      } else {
        setQuiz(null);
      }
    } catch (err: any) {
      console.error('Error fetching quiz data:', err);
      setError(err.message || 'Failed to load quiz');
      setQuiz(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedAnswers({});
    setFeedback([]);
    if (courseId && lessonId) {
      fetchQuizData();
    }
  }, [courseId, lessonId, user?.id]);

  const selectAnswer = (questionId: string, answerId: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: answerId,
    }));
  };

  const toggleMultiAnswer = (questionId: string, answerId: string) => {
    setSelectedAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const next = current.includes(answerId)
        ? current.filter((id) => id !== answerId)
        : [...current, answerId];
      return {
        ...prev,
        [questionId]: next,
      };
    });
  };

  const submitQuiz = async () => {
    if (!courseId || !lessonId || !quiz) return { error: 'No quiz available' };
    if (!user) return { error: 'Please sign in to submit quizzes and earn XP' };

    setSubmitting(true);

    try {
      const res = await quizApi.submitLessonQuiz(courseId, lessonId, selectedAnswers);
      if (res.success && res.data) {
        setAttempt(res.data.attempt);
        setAttempts(res.data.attempts || [res.data.attempt]);
        setFeedback(res.data.feedback || []);
        if (res.data.xpAwarded > 0) {
          refreshProfile().catch(() => {});
        }
        return {
          error: null,
          score: res.data.score,
          maxScore: res.data.maxScore,
          passed: res.data.passed,
          xpAwarded: res.data.xpAwarded || 0,
          alreadyPassedBefore: Boolean(res.data.alreadyPassedBefore),
        };
      }
      throw new Error(res.message || 'Failed to submit quiz');
    } catch (err: any) {
      console.error('Error submitting quiz:', err);
      return { error: err.message || 'Failed to submit quiz' };
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setAttempt(null);
    setFeedback([]);
  };

  const answeredCount = quiz
    ? quiz.questions.filter((q) => {
        const val = selectedAnswers[q.id];
        return Array.isArray(val) ? val.length > 0 : Boolean(val);
      }).length
    : 0;

  const isAllAnswered = () => {
    if (!quiz) return false;
    return answeredCount === quiz.questions.length;
  };

  return {
    quiz,
    attempt,
    attempts,
    feedback,
    selectedAnswers,
    answeredCount,
    loading,
    submitting,
    error,
    selectAnswer,
    toggleMultiAnswer,
    submitQuiz,
    resetQuiz,
    isAllAnswered,
    refetch: fetchQuizData,
  };
}
