import { useState, useCallback } from 'react';
import { platformApi } from '@/services/api';

export interface YouTubeChapter {
  title: string;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  duration: string;
}

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnail: string;
  position: number;
  channelTitle: string;
  duration?: string;
  durationSeconds?: number;
  chapters?: YouTubeChapter[];
}

export interface YouTubePlaylist {
  playlistId: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  videoCount: number;
  duration?: string;
  totalDurationSeconds?: number;
  videos: YouTubeVideo[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function useYouTubePlaylists() {
  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [recommendedCourses, setRecommendedCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSuggestions = useCallback(async (q?: string) => {
    try {
      const res = await platformApi.getYoutubeSuggestions(q);
      if (res.success && res.data) {
        if (Array.isArray(res.data.topicSuggestions)) {
          setSuggestions(res.data.topicSuggestions);
        }
        if (Array.isArray(res.data.recommendedCourses)) {
          setRecommendedCourses(res.data.recommendedCourses);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const searchPlaylists = useCallback(async (query: string, maxResults = 5) => {
    setLoading(true);
    setError(null);

    try {
      const res = await platformApi.searchYoutube(query, maxResults);
      if (res.success && Array.isArray(res.data)) {
        setPlaylists(res.data);
        if (Array.isArray(res.suggestions) && res.suggestions.length > 0) {
          setSuggestions(res.suggestions);
        } else {
          fetchSuggestions(query);
        }
        return res.data;
      }
    } catch (err: any) {
      setError(err.message || 'Failed to search YouTube courses');
    } finally {
      setLoading(false);
    }
    return [];
  }, [fetchSuggestions]);

  const generateQuiz = async (
    videoTitle: string,
    videoDescription: string,
    videoId?: string,
    chapter?: { chapterTitle?: string; startSeconds?: number; endSeconds?: number }
  ): Promise<QuizQuestion[]> => {
    try {
      const res = await platformApi.generateYoutubeQuiz(videoTitle, videoDescription, videoId, chapter);
      if (res.success && Array.isArray(res.data)) {
        return res.data;
      }
    } catch {
      // ignore
    }
    return [];
  };

  return {
    playlists,
    suggestions,
    recommendedCourses,
    loading,
    error,
    searchPlaylists,
    fetchSuggestions,
    generateQuiz,
  };
}
