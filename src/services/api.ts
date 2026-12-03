/**
 * Centralized API service communicating via HTTP requests with the Express.js Backend.
 */

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  '/api';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
  total?: number;
  page?: number;
  pages?: number;
  totalPages?: number;
  enrolled?: boolean;
  rsvped?: boolean;
  xpAwarded?: number;
  suggestions?: string[];
}

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('beyondextra_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (
        response.status === 401 &&
        !endpoint.startsWith('/auth/login') &&
        !endpoint.startsWith('/auth/register')
      ) {
        localStorage.removeItem('beyondextra_token');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('beyondextra-auth-expired', {
              detail: json.message || 'Session expired. Please sign in again.',
            })
          );
        }
      }
      throw new Error(json.message || `Request failed with status ${response.status}`);
    }

    return json;
  } catch (error: any) {
    console.warn(`[API] Error calling ${endpoint}:`, error.message);
    throw error;
  }
}

// 1. Authentication Endpoints
export const authApi = {
  register: (payload: { name: string; email: string; password: string; role?: string }) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request('/auth/me', { method: 'GET' }),

  getGoogleStatus: () => request<{ configured: boolean; redirectUri: string; hasClientId: boolean }>('/auth/google/status', { method: 'GET' }),

  exchangeGoogleCode: (code: string) =>
    request('/auth/google/exchange', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  getGoogleStartUrl: (returnTo = '/dashboard') =>
    `${API_BASE_URL}/auth/google?returnTo=${encodeURIComponent(returnTo)}`,
};

// 2. Courses Endpoints
export const coursesApi = {
  getFeatured: () => request('/courses/featured'),
  getAll: (params?: { category?: string; level?: string; search?: string; sort?: string; includeDrafts?: boolean; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'All') query.append('category', params.category);
    if (params?.level && params.level !== 'all') query.append('level', params.level);
    if (params?.search) query.append('search', params.search);
    if (params?.sort) query.append('sort', params.sort);
    if (params?.includeDrafts) query.append('includeDrafts', 'true');
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    return request(`/courses${qs}`, { method: 'GET' });
  },

  getById: (id: string) => request(`/courses/${id}`, { method: 'GET' }),

  getInstructorMine: () => request('/courses/instructor/mine', { method: 'GET' }),

  getForManage: (id: string) => request(`/courses/${id}/manage`, { method: 'GET' }),

  getStudents: (id: string) => request(`/courses/${id}/students`, { method: 'GET' }),

  uploadMedia: (filename: string, dataBase64: string) =>
    request('/courses/upload-media', {
      method: 'POST',
      body: JSON.stringify({ filename, dataBase64 }),
    }),

  enroll: (id: string) => request(`/courses/${id}/enroll`, { method: 'POST' }),

  importYoutube: (payload: {
    title: string;
    description?: string;
    thumbnail?: string;
    channelTitle?: string;
    category?: string;
    videos: any[];
  }) =>
    request('/courses/import-youtube', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  create: (courseData: any) =>
    request('/courses', {
      method: 'POST',
      body: JSON.stringify(courseData),
    }),

  update: (id: string, courseData: any) =>
    request(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(courseData),
    }),

  delete: (id: string) =>
    request(`/courses/${id}`, {
      method: 'DELETE',
    }),

  getLessonStudyPack: (courseId: string, lessonId: string) =>
    request<{
      filenameBase: string;
      transcriptFilename: string;
      transcript: string;
      txt: string;
      html: string;
      hasCaptions: boolean;
      chapterCount: number;
    }>(`/courses/${courseId}/lessons/${lessonId}/study-pack`, { method: 'GET' }),
};

// 3. Lessons, Progress & Quizzes Endpoints
export const lessonProgressApi = {
  getProgress: (courseId: string) =>
    request(`/courses/${courseId}/progress`, { method: 'GET' }),

  updateProgress: (courseId: string, lessonId: string, data: { watchTimeSeconds?: number; completed?: boolean }) =>
    request(`/courses/${courseId}/lessons/${lessonId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  saveNote: (courseId: string, lessonId: string, data: { content?: string; bookmarked?: boolean; assignmentSubmission?: string }) =>
    request(`/courses/${courseId}/lessons/${lessonId}/note`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const quizApi = {
  getLessonQuiz: (courseId: string, lessonId: string) =>
    request(`/courses/${courseId}/lessons/${lessonId}/quiz`, { method: 'GET' }),

  submitLessonQuiz: (courseId: string, lessonId: string, selected_answers: Record<string, string | string[]>) =>
    request(`/courses/${courseId}/lessons/${lessonId}/quiz/submit`, {
      method: 'POST',
      body: JSON.stringify({ selected_answers }),
    }),
};

// 4. Community Endpoints
export const communityApi = {
  getThreads: (params?: { category?: string; courseId?: string; search?: string; sort?: string; page?: number; limit?: number; includeHidden?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.courseId) query.append('courseId', params.courseId);
    if (params?.search) query.append('search', params.search);
    if (params?.sort) query.append('sort', params.sort);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.includeHidden) query.append('includeHidden', 'true');

    const qs = query.toString() ? `?${query.toString()}` : '';
    return request(`/community${qs}`, { method: 'GET' });
  },

  getStats: () => request('/community/stats', { method: 'GET' }),

  getThreadById: (id: string) => request(`/community/${id}`, { method: 'GET' }),

  createThread: (data: { title: string; content: string; category?: string; courseId?: string; authorAvatar?: string }) =>
    request('/community', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  addReply: (threadId: string, content: string) =>
    request(`/community/${threadId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  toggleLike: (threadId: string) =>
    request(`/community/${threadId}/like`, { method: 'POST' }),

  toggleSolve: (threadId: string) =>
    request(`/community/${threadId}/solve`, { method: 'PATCH' }),

  reportThread: (threadId: string, reason: string) =>
    request(`/community/${threadId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getReportedThreads: () => request('/community/moderation/reported', { method: 'GET' }),

  moderateThread: (threadId: string, action: 'hide' | 'unhide' | 'dismiss_reports' | 'pin' | 'unpin') =>
    request(`/community/${threadId}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    }),

  updateThread: (id: string, data: any) =>
    request(`/community/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteThread: (id: string) =>
    request(`/community/${id}`, {
      method: 'DELETE',
    }),
};

// 5. User, Enrollments, Gamification & Accessibility Endpoints
export const userApi = {
  getProfile: () => request('/users/profile', { method: 'GET' }),

  getEnrollments: () => request('/users/enrollments', { method: 'GET' }),

  getDashboardInsights: () => request('/users/dashboard-insights', { method: 'GET' }),

  updateProfile: (data: any) =>
    request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateAccessibility: (settings: any) =>
    request('/users/accessibility', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  getLeaderboard: (limit = 20) => request(`/users/leaderboard?limit=${limit}`, { method: 'GET' }),

  getGamification: () => request('/users/gamification', { method: 'GET' }),

  redeemReward: (rewardId: string) =>
    request('/users/rewards/redeem', {
      method: 'POST',
      body: JSON.stringify({ rewardId }),
    }),
};

// 6. AI Chat Endpoints
export const chatApi = {
  getConversations: () => request('/chat/conversations', { method: 'GET' }),

  createConversation: (title?: string) =>
    request('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  getConversationById: (id: string) =>
    request(`/chat/conversations/${id}`, { method: 'GET' }),

  deleteConversation: (id: string) =>
    request(`/chat/conversations/${id}`, { method: 'DELETE' }),

  sendMessage: (conversationId: string, content: string, language: string) =>
    request(`/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, language }),
    }),
};

// 7. Admin Endpoints
export const adminApi = {
  getOverview: () => request('/admin/overview', { method: 'GET' }),

  getUsers: (params?: { search?: string; role?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.role && params.role !== 'all') query.append('role', params.role);
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request(`/admin/users${qs}`, { method: 'GET' });
  },

  createUser: (data: any) =>
    request('/admin/users', { method: 'POST', body: JSON.stringify(data) }),

  updateUser: (id: string, data: any) =>
    request(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteUser: (id: string) =>
    request(`/admin/users/${id}`, { method: 'DELETE' }),

  getTickets: () => request('/admin/tickets', { method: 'GET' }),

  updateTicketStatus: (id: string, status: string) =>
    request(`/admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getSettings: () => request('/admin/settings', { method: 'GET' }),

  updateSettings: (data: any) =>
    request('/admin/settings', { method: 'PUT', body: JSON.stringify(data) }),
};

// 8. Platform Stats, Events, Languages, YouTube & Support Endpoints
export const platformApi = {
  getStats: () => request('/platform/stats', { method: 'GET' }),
  getLanguages: () => request('/platform/languages', { method: 'GET' }),
  getTestimonials: () => request('/platform/testimonials', { method: 'GET' }),
  getSiteContent: (key: string) => request(`/platform/content/${encodeURIComponent(key)}`, { method: 'GET' }),
  getKnowledge: (q?: string) =>
    request(`/platform/knowledge${q ? `?q=${encodeURIComponent(q)}` : ''}`, { method: 'GET' }),
  getEvents: () => request('/platform/events', { method: 'GET' }),
  toggleEventRsvp: (eventId: string) => request(`/platform/events/${eventId}/rsvp`, { method: 'POST' }),

  searchYoutube: (q: string, maxResults = 6) =>
    request(`/platform/youtube/search?q=${encodeURIComponent(q)}&maxResults=${maxResults}`, { method: 'GET' }),

  getYoutubeSuggestions: (q?: string) =>
    request(`/platform/youtube/suggestions${q ? `?q=${encodeURIComponent(q)}` : ''}`, { method: 'GET' }),

  generateYoutubeQuiz: (
    videoTitle: string,
    videoDescription: string,
    videoId?: string,
    chapter?: { chapterTitle?: string; startSeconds?: number; endSeconds?: number }
  ) =>
    request('/platform/youtube/quiz', {
      method: 'POST',
      body: JSON.stringify({
        videoTitle,
        videoDescription,
        videoId,
        ...(chapter || {}),
      }),
    }),

  getYoutubeStudyPack: (payload: {
    videoId: string;
    videoTitle: string;
    videoDescription?: string;
    channelTitle?: string;
    playlistTitle?: string;
    chapterTitle?: string;
    startSeconds?: number;
    endSeconds?: number;
  }) =>
    request<{
      filenameBase: string;
      transcriptFilename: string;
      transcript: string;
      txt: string;
      html: string;
      hasCaptions: boolean;
      chapterCount: number;
    }>('/platform/youtube/study-pack', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordYoutubeProgress: (payload: {
    xp?: number;
    isQuiz?: boolean;
    videoId?: string;
    title?: string;
    channelTitle?: string;
    topic?: string;
  }) =>
    request('/platform/youtube/progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitContact: (data: {
    name: string;
    email: string;
    type?: 'contact' | 'accommodation' | 'support';
    subject: string;
    message: string;
    accommodationDetails?: string;
  }) =>
    request('/platform/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
