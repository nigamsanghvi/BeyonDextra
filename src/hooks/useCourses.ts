import { useState, useEffect } from 'react';
import { coursesApi } from '@/services/api';

export interface CourseSummary {
  id: string;
  _id?: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  thumbnail?: string;
  difficulty: string | null;
  level?: string;
  category?: string;
  duration?: string;
  duration_hours: number | null;
  instructorName?: string;
  rating?: number;
  enrolledCount?: number;
  accessibilityFeatures?: string[];
  lesson_count?: number;
  module_count?: number;
}

export function useCourses() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coursesApi.getAll({ limit: 50 });
      if (res.success && Array.isArray(res.data)) {
        const mapped: CourseSummary[] = res.data.map((c: any) => ({
          id: c._id || c.id,
          _id: c._id,
          title: c.title,
          description: c.description,
          thumbnail_url: c.thumbnail,
          thumbnail: c.thumbnail,
          difficulty: c.level,
          level: c.level,
          category: c.category,
          duration: c.duration,
          duration_hours: c.duration_hours || 4,
          instructorName: c.instructorName,
          rating: c.rating,
          enrolledCount: c.enrolledCount,
          accessibilityFeatures: c.accessibilityFeatures,
          module_count: c.modules?.length || 0,
          lesson_count: (c.modules || []).reduce((sum: number, m: any) => sum + (m.lessons?.length || 0), 0),
        }));
        setCourses(mapped);
      }
    } catch (err: any) {
      console.error('Error fetching courses:', err);
      setError(err.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  return {
    courses,
    loading,
    error,
    refetch: fetchCourses,
  };
}
