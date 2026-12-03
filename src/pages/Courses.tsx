import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Search,
  CheckCircle2,
  BookOpen,
  Play,
  Youtube,
  Loader2,
  ExternalLink,
  ChevronDown,
  Trophy,
  X,
  ArrowRight,
  HandMetal,
  Clock,
  Sparkles,
  Users,
  Download,
  FileText,
} from 'lucide-react';
import { useYouTubePlaylists, YouTubePlaylist, YouTubeVideo, QuizQuestion } from '@/hooks/useYouTubePlaylists';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi, userApi, platformApi } from '@/services/api';
import { useVoice } from '@/hooks/useVoice';
import { useToast } from '@/hooks/use-toast';
import { triggerTextFileDownload } from '@/lib/download';

function getProgress(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem('yt_progress') || '{}');
  } catch {
    return {};
  }
}

function setProgress(videoId: string, completed: boolean) {
  const p = getProgress();
  p[videoId] = completed;
  localStorage.setItem('yt_progress', JSON.stringify(p));
}

function getPlaylistProgress(videos: YouTubeVideo[]) {
  const p = getProgress();
  const completed = videos.filter((v) => p[v.videoId]).length;
  return {
    completed,
    total: videos.length,
    percent: videos.length > 0 ? Math.round((completed / videos.length) * 100) : 0,
  };
}

function VoiceSearch({ onResult }: { onResult: (text: string) => void }) {
  const { startRecording, stopRecording, isRecording, isProcessing } = useVoice();
  const { toast } = useToast();
  const { t } = useLanguage();
  return <Button type="button" variant="outline" aria-pressed={isRecording} disabled={isProcessing}
    onClick={() => isRecording ? stopRecording() : startRecording(onResult, (description) => toast({ title: t('catalog.voice'), description }), false)}>
    {t(isRecording ? 'catalog.stop' : 'catalog.voice')}
  </Button>;
}

export default function CoursesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentLanguage, t } = useLanguage();
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const {
    playlists,
    suggestions,
    recommendedCourses,
    loading,
    error,
    searchPlaylists,
    fetchSuggestions,
    generateQuiz,
  } = useYouTubePlaylists();

  const [searchQuery, setSearchQuery] = useState('');
  const [platformCourses, setPlatformCourses] = useState<any[]>([]);
  const [loadingPlatform, setLoadingPlatform] = useState(true);
  const [courseFilterSearch, setCourseFilterSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [enrollmentMap, setEnrollmentMap] = useState<Map<string, number>>(new Map());

  const [hasSearched, setHasSearched] = useState(false);
  const [expandedPlaylist, setExpandedPlaylist] = useState<string | null>(null);
  const [importingPlaylistId, setImportingPlaylistId] = useState<string | null>(null);

  const handleOpenAsFullCourse = async (playlist: YouTubePlaylist) => {
    setImportingPlaylistId(playlist.playlistId);
    try {
      const res = await coursesApi.importYoutube({
        title: playlist.title,
        description: playlist.description,
        thumbnail: playlist.thumbnail,
        channelTitle: playlist.channelTitle,
        category: searchQuery || 'YouTube Courses',
        videos: playlist.videos,
      });
      if (res.success && res.data?._id) {
        toast({ title: 'Course Ready!', description: 'Opening full course with progress tracking & quizzes.' });
        navigate(`/courses/${res.data._id}`);
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Could not open course', variant: 'destructive' });
    } finally {
      setImportingPlaylistId(null);
    }
  };

  // Quiz state for YouTube videos
  const [quizVideo, setQuizVideo] = useState<YouTubeVideo | null>(null);
  const [quizChapter, setQuizChapter] = useState<{ title: string; startSeconds: number; endSeconds: number } | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [_, setForceUpdate] = useState(0);
  const [playingVideo, setPlayingVideo] = useState<YouTubeVideo | null>(null);
  const [playingStartSeconds, setPlayingStartSeconds] = useState<number>(0);
  const [playingTitle, setPlayingTitle] = useState<string>('');
  const [downloadingPackKey, setDownloadingPackKey] = useState<string | null>(null);

  // Load MongoDB Platform Courses
  useEffect(() => {
    setLoadingPlatform(true);
    coursesApi
      .getAll({ limit: 50 })
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length) {
          setPlatformCourses(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPlatform(false));
  }, []);

  // Load user enrollments if signed in
  useEffect(() => {
    if (!user) {
      setEnrollmentMap(new Map());
      return;
    }
    userApi
      .getEnrollments()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          const map = new Map<string, number>();
          res.data.forEach((e: any) => map.set(e.courseId, e.progress || 0));
          setEnrollmentMap(map);
        }
      })
      .catch(() => {});
  }, [user?.id]);

  // Auto-search from query param & load dynamic personalized suggestions
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setSearchQuery(q);
      setCourseFilterSearch(q);
      setHasSearched(true);
      setExpandedPlaylist(null);
      const langSuffix = currentLanguage !== 'en' ? ` ${currentLanguage}` : '';
      searchPlaylists(q + langSuffix, 8);
    } else {
      fetchSuggestions();
      searchPlaylists('Accessible Web Development Python', 8);
    }
  }, [user?.id, searchParams, currentLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useMemo(() => {
    const cats = Array.from(new Set(platformCourses.map((c) => c.category).filter(Boolean)));
    return ['All', ...cats];
  }, [platformCourses]);

  const filteredPlatformCourses = useMemo(() => {
    return platformCourses.filter((c) => {
      const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
      const matchesLevel = selectedLevel === 'all' || c.level === selectedLevel;
      const q = courseFilterSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.title?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q);
      return matchesCat && matchesLevel && matchesSearch;
    });
  }, [platformCourses, selectedCategory, selectedLevel, courseFilterSearch]);

  const handleSearch = async (query?: string) => {
    const q = query || searchQuery;
    if (!q.trim()) return;
    setSearchQuery(q);
    setHasSearched(true);
    setExpandedPlaylist(null);
    const langSuffix = currentLanguage !== 'en' ? ` ${currentLanguage}` : '';
    await searchPlaylists(q + langSuffix, 8);
  };

  const openVideo = (video: YouTubeVideo, startSeconds = 0, customTitle?: string) => {
    setPlayingVideo(video);
    setPlayingStartSeconds(startSeconds);
    setPlayingTitle(customTitle ? `${video.title} — ${customTitle}` : video.title);
    const alreadyWatched = getProgress()[video.videoId];
    setProgress(video.videoId, true);
    setForceUpdate((p) => p + 1);

    if (user && !alreadyWatched) {
      platformApi
        .recordYoutubeProgress({
          xp: 25,
          isQuiz: false,
          videoId: video.videoId,
          title: video.title,
          channelTitle: video.channelTitle,
          topic: searchQuery || video.title,
        })
        .then(() => {
          refreshProfile().catch(() => {});
          fetchSuggestions(searchQuery || video.title);
          toast({ title: '+25 XP Earned!', description: 'Watched video saved to your MongoDB learning history.' });
        })
        .catch(() => {});
    }
  };

  const closeVideo = () => {
    setPlayingVideo(null);
    setPlayingStartSeconds(0);
    setPlayingTitle('');
  };

  const handleDownloadStudyPack = async (
    video: YouTubeVideo,
    mode: 'html' | 'transcript',
    playlistTitle?: string,
    chapter?: { title: string; startSeconds: number; endSeconds: number } | null
  ) => {
    const key = `${video.videoId}-${mode}-${chapter?.startSeconds || 0}`;
    setDownloadingPackKey(key);
    try {
      const res = await platformApi.getYoutubeStudyPack({
        videoId: video.videoId,
        videoTitle: video.title,
        videoDescription: video.description,
        channelTitle: video.channelTitle,
        playlistTitle,
        chapterTitle: chapter?.title,
        startSeconds: chapter?.startSeconds,
        endSeconds: chapter?.endSeconds,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Could not generate study pack');
      }
      if (mode === 'html') {
        triggerTextFileDownload(`${res.data.filenameBase}.html`, res.data.html, 'text/html;charset=utf-8');
        toast({
          title: 'Offline Study Pack Downloaded',
          description: res.data.hasCaptions
            ? 'Includes full YouTube caption transcript, chapters, notes & quiz.'
            : 'Includes lesson notes, chapters, YouTube link & quiz.',
        });
      } else {
        triggerTextFileDownload(res.data.transcriptFilename, res.data.transcript);
        toast({
          title: 'Transcript Downloaded (.txt)',
          description: res.data.hasCaptions
            ? 'Timestamped YouTube caption transcript saved.'
            : 'No YouTube captions found; exported lesson reference.',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Download Failed',
        description: err.message || 'Could not build study pack.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingPackKey(null);
    }
  };

  const startQuiz = async (
    video: YouTubeVideo,
    chapter?: { title: string; startSeconds: number; endSeconds: number } | null
  ) => {
    setQuizVideo(video);
    setQuizChapter(chapter || null);
    setQuizLoading(true);
    setQuizQuestions([]);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setQuizFinished(false);

    const questions = await generateQuiz(
      video.title,
      video.description,
      video.videoId,
      chapter
        ? {
            chapterTitle: chapter.title,
            startSeconds: chapter.startSeconds,
            endSeconds: chapter.endSeconds,
          }
        : undefined
    );
    setQuizQuestions(questions);
    setQuizLoading(false);
  };

  const handleAnswer = (idx: number) => {
    if (showResult) return;
    setSelectedAnswer(idx);
    setShowResult(true);
    if (idx === quizQuestions[currentQuestion].correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion((c) => c + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizFinished(true);
      if (user && score >= quizQuestions.length * 0.7) {
        platformApi
          .recordYoutubeProgress({
            xp: 50,
            isQuiz: true,
            videoId: quizVideo?.videoId,
            title: quizVideo?.title,
            channelTitle: quizVideo?.channelTitle,
          })
          .then(() => {
            refreshProfile().catch(() => {});
            toast({ title: 'Quiz Passed! +50 XP', description: 'Great job reinforcing what you watched.' });
          })
          .catch(() => {});
      }
    }
  };

  const closeQuiz = () => {
    setQuizVideo(null);
    setQuizChapter(null);
    setQuizQuestions([]);
  };

  return (
    <Layout>
      {/* Hero */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4">
              {t('catalog.title')}
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              {t('catalog.description')}
            </p>

            {/* Search YouTube */}
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder={t('catalog.playlists')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10 h-12 text-base"
                  aria-label="Search YouTube playlists"
                />
              </div>
              <VoiceSearch onResult={handleSearch} />
              <Button onClick={() => handleSearch()} size="lg" disabled={loading} className="h-12">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('catalog.search')}
              </Button>
            </div>

            {/* Dynamic Suggestions from YouTube + MongoDB */}
            {suggestions.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  {hasSearched
                    ? `Related YouTube course suggestions for "${searchQuery}":`
                    : user
                    ? 'Suggested for you based on your learning:'
                    : 'Trending YouTube course topics:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSearch(s)}
                      className="px-3 py-1.5 rounded-full text-sm bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {recommendedCourses.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Recommended next courses:</span>
                {recommendedCourses.map((rc) => (
                  <Link
                    key={rc._id}
                    to={`/courses/${rc._id}`}
                    className="px-2.5 py-1 rounded-md bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
                  >
                    {rc.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Catalog */}
      <section className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Platform Inclusive Courses from MongoDB */}
          <div className="mb-16">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div>
                <span className="badge-secondary inline-flex items-center gap-1.5 mb-2 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Accessible Curriculum
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground">
                  {t('catalog.curriculum')}
                </h2>

              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder={t('catalog.filter')}
                    value={courseFilterSearch}
                    onChange={(e) => setCourseFilterSearch(e.target.value)}
                    className="pl-9 w-48"
                    aria-label="Filter platform courses"
                  />
                </div>
                <VoiceSearch onResult={setCourseFilterSearch} />
                <select
                  aria-label="Filter by level"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="px-3 py-2 border border-input rounded-md bg-background text-sm"
                >
                  <option value="all">All Levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-2 mb-6">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {loadingPlatform && !platformCourses.length ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredPlatformCourses.length === 0 ? (
              <div className="text-center py-10 bg-muted/30 rounded-2xl border border-border">
                <p className="text-muted-foreground">No platform courses match your filter criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPlatformCourses.map((c) => {
                  const cid = c._id || c.id;
                  const enrolledProgress = enrollmentMap.get(cid);
                  const isEnrolled = enrolledProgress !== undefined;

                  return (
                    <div
                      key={cid}
                      className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all flex flex-col group"
                    >
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={c.thumbnail}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-semibold px-2.5 py-1 rounded-full shadow">
                          {c.category}
                        </span>
                        {c.modules?.some((m: any) => m.lessons?.some((l: any) => l.hasSignLanguage)) && <span className="absolute top-3 right-3 bg-black/80 backdrop-blur-sm text-white text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow">
                          <HandMetal className="w-3.5 h-3.5 text-secondary" />
                          Sign Language Ready
                        </span>}
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-2">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {c.duration}
                            </span>
                            <span>•</span>
                            <span className="capitalize">{c.level}</span>
                            <span>•</span>
                            <span>⭐ {c.rating || 4.8}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" /> {c.enrolledCount || 0}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold font-display text-foreground mb-2 group-hover:text-primary transition-colors">
                            {c.title}
                          </h3>
                          <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                            {c.description}
                          </p>
                          {isEnrolled && (
                            <div className="mb-4">
                              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                <span>Enrolled</span>
                                <span>{enrolledProgress}%</span>
                              </div>
                              <Progress value={enrolledProgress} className="h-1.5" />
                            </div>
                          )}
                        </div>
                        <Button asChild className="w-full">
                          <Link to={`/courses/${cid}`}>
                            <Play className="w-4 h-4 mr-2" />
                            {isEnrolled ? 'Continue Course' : t('catalog.open')}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* YouTube Playlists Section */}
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-display font-bold flex items-center gap-2">
                <Youtube className="w-6 h-6 text-destructive" />
                {hasSearched ? `YouTube Playlists for "${searchQuery}"` : 'Curated Video Learning Playlists'}
              </h2>
            </div>

            {error && (
              <div className="bg-destructive/10 text-destructive p-4 rounded-lg mb-6">{error}</div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Searching playlists...</p>
              </div>
            )}

            {!loading && playlists.length === 0 && (
              <div className="text-center py-12">
                <Youtube className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No playlists found</h3>
                <p className="text-muted-foreground">Try searching another topic above.</p>
              </div>
            )}

            {!loading && playlists.length > 0 && (
              <div className="space-y-6">
                {playlists.map((playlist, idx) => {
                  const prog = getPlaylistProgress(playlist.videos);
                  const isExpanded = expandedPlaylist === playlist.playlistId;

                  return (
                    <motion.article
                      key={playlist.playlistId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="card-interactive overflow-hidden"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative w-full sm:w-64 flex-shrink-0">
                          <img
                            src={playlist.thumbnail}
                            alt={playlist.title}
                            className="w-full aspect-video object-cover rounded-lg"
                          />
                          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-0.5 rounded">
                            {playlist.videoCount} videos{playlist.duration ? ` • ${playlist.duration}` : ''}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg mb-1 line-clamp-2">{playlist.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{playlist.channelTitle}</p>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{playlist.description}</p>

                          {prog.completed > 0 && (
                            <div className="mb-3">
                              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                <span>{prog.completed}/{prog.total} completed</span>
                                <span>{prog.percent}%</span>
                              </div>
                              <Progress value={prog.percent} className="h-1.5" />
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleOpenAsFullCourse(playlist)}
                              disabled={importingPlaylistId === playlist.playlistId}
                            >
                              {importingPlaylistId === playlist.playlistId ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-1" />
                              ) : (
                                <Play className="w-4 h-4 mr-1" />
                              )}
                              Open Full Course
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setExpandedPlaylist(isExpanded ? null : playlist.playlistId)}
                            >
                              {isExpanded ? 'Hide' : 'Preview'} Lessons
                              <ChevronDown
                                className={`w-4 h-4 ml-1 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                              />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 pt-4 border-t border-border space-y-2">
                              {playlist.videos.map((video, vIdx) => {
                                const isWatched = getProgress()[video.videoId];
                                const chapters = Array.isArray(video.chapters) ? video.chapters : [];
                                return (
                                  <div key={video.videoId} className="space-y-1.5">
                                    <div
                                      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                                        isWatched ? 'bg-success/10' : 'hover:bg-muted/50'
                                      }`}
                                    >
                                      <span
                                        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                                          isWatched
                                            ? 'bg-success text-success-foreground'
                                            : 'bg-muted text-muted-foreground'
                                        }`}
                                      >
                                        {isWatched ? <CheckCircle2 className="w-4 h-4" /> : vIdx + 1}
                                      </span>
                                      <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm line-clamp-1">{video.title}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {video.channelTitle}
                                          {video.duration ? ` • ${video.duration}` : ''}
                                          {chapters.length >= 2 ? ` • ${chapters.length} chapters` : ''}
                                        </p>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          disabled={downloadingPackKey !== null}
                                          onClick={() => handleDownloadStudyPack(video, 'html', playlist.title)}
                                          className="text-xs"
                                          title="Download Offline Study Pack (.html) with transcript, notes & quiz"
                                        >
                                          {downloadingPackKey === `${video.videoId}-html-0` ? (
                                            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                          ) : (
                                            <Download className="w-3.5 h-3.5 mr-1" />
                                          )}
                                          Study Pack
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => startQuiz(video)}
                                          className="text-xs"
                                        >
                                          <BookOpen className="w-3.5 h-3.5 mr-1" />
                                          Quiz
                                        </Button>
                                        <Button size="sm" onClick={() => openVideo(video)}>
                                          <Play className="w-3.5 h-3.5 mr-1" />
                                          Watch
                                        </Button>
                                      </div>
                                    </div>
                                    {chapters.length >= 2 && (
                                      <div className="ml-10 pl-3 border-l-2 border-primary/20 space-y-1">
                                        {chapters.map((ch, cIdx) => (
                                          <div
                                            key={`${video.videoId}-ch-${cIdx}`}
                                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-muted/30 hover:bg-muted/60 text-xs"
                                          >
                                            <div className="min-w-0 flex-1">
                                              <span className="font-medium text-foreground line-clamp-1">
                                                Ch {cIdx + 1}: {ch.title}
                                              </span>
                                              {ch.duration && (
                                                <span className="text-muted-foreground"> ({ch.duration})</span>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                              <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-7 px-2 text-xs"
                                                onClick={() => startQuiz(video, ch)}
                                              >
                                                <BookOpen className="w-3 h-3 mr-1" />
                                                Quiz
                                              </Button>
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 px-2 text-xs"
                                                onClick={() => openVideo(video, ch.startSeconds, ch.title)}
                                              >
                                                <Play className="w-3 h-3 mr-1" />
                                                Play
                                              </Button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quiz Modal */}
      <AnimatePresence>
        {quizVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
            onClick={closeQuiz}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card rounded-xl border border-border max-w-lg w-full max-h-[90vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-display font-bold text-lg">
                    {quizChapter ? `Chapter Quiz: ${quizChapter.title}` : 'Video Quiz'}
                  </h2>
                  <p className="text-sm text-muted-foreground line-clamp-1">{quizVideo.title}</p>
                </div>
                <button onClick={closeQuiz} className="p-1 hover:bg-muted rounded-md" aria-label="Close quiz">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {quizLoading && (
                <div className="flex flex-col items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
                  <p className="text-muted-foreground text-sm">Generating quiz from video content...</p>
                </div>
              )}

              {!quizLoading && quizQuestions.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Could not generate quiz. Try again.</p>
                  <Button className="mt-4" onClick={() => startQuiz(quizVideo, quizChapter)}>
                    Retry
                  </Button>
                </div>
              )}

              {!quizLoading && quizQuestions.length > 0 && !quizFinished && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-muted-foreground">
                      Question {currentQuestion + 1} of {quizQuestions.length}
                    </span>
                    <span className="text-sm font-medium text-primary">Score: {score}</span>
                  </div>
                  <Progress value={((currentQuestion + 1) / quizQuestions.length) * 100} className="h-1.5 mb-6" />

                  <p className="font-semibold mb-4">{quizQuestions[currentQuestion].question}</p>

                  <div className="space-y-2">
                    {quizQuestions[currentQuestion].options.map((opt, i) => {
                      let extraClass = '';
                      if (showResult) {
                        if (i === quizQuestions[currentQuestion].correctIndex) {
                          extraClass = 'border-success bg-success/10 text-success';
                        } else if (i === selectedAnswer) {
                          extraClass = 'border-destructive bg-destructive/10 text-destructive';
                        }
                      }
                      return (
                        <button
                          key={i}
                          onClick={() => handleAnswer(i)}
                          disabled={showResult}
                          className={`w-full text-left p-3 rounded-lg border transition-colors ${
                            extraClass || 'border-border hover:bg-muted/50'
                          } ${selectedAnswer === i && !showResult ? 'border-primary bg-primary/10' : ''}`}
                        >
                          <span className="font-medium mr-2">{String.fromCharCode(65 + i)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {showResult && (
                    <div className="mt-4">
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                        {quizQuestions[currentQuestion].explanation}
                      </p>
                      <Button className="mt-3 w-full" onClick={nextQuestion}>
                        {currentQuestion < quizQuestions.length - 1 ? 'Next Question' : 'See Results'}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {quizFinished && (
                <div className="text-center py-6">
                  <Trophy
                    className={`w-16 h-16 mx-auto mb-4 ${
                      score >= quizQuestions.length * 0.7 ? 'text-yellow-500' : 'text-muted-foreground'
                    }`}
                  />
                  <h3 className="font-display font-bold text-2xl mb-1">
                    {score} / {quizQuestions.length}
                  </h3>
                  <p className="text-muted-foreground mb-2">
                    {score >= quizQuestions.length * 0.7 ? 'Great job! You passed!' : 'Keep learning and try again.'}
                  </p>
                  <p className="text-sm text-muted-foreground mb-6">
                    {Math.round((score / quizQuestions.length) * 100)}% correct
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button variant="outline" onClick={closeQuiz}>
                      Close
                    </Button>
                    <Button onClick={() => startQuiz(quizVideo, quizChapter)}>Retake Quiz</Button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Player Modal */}
      <AnimatePresence>
        {playingVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={closeVideo}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-white font-semibold line-clamp-1 flex-1 mr-4">{playingTitle || playingVideo.title}</h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={downloadingPackKey !== null}
                    onClick={() => handleDownloadStudyPack(playingVideo, 'html')}
                    className="text-white/80 hover:text-white text-xs sm:text-sm flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" /> Study Pack
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPackKey !== null}
                    onClick={() => handleDownloadStudyPack(playingVideo, 'transcript')}
                    className="text-white/80 hover:text-white text-xs sm:text-sm flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-md"
                  >
                    <FileText className="w-3.5 h-3.5" /> Transcript
                  </button>
                  <a
                    href={`https://www.youtube.com/watch?v=${playingVideo.videoId}${playingStartSeconds > 0 ? `&t=${playingStartSeconds}s` : ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/70 hover:text-white text-sm flex items-center gap-1"
                  >
                    Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button onClick={closeVideo} className="text-white/70 hover:text-white p-1" aria-label="Close video">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="aspect-video rounded-lg overflow-hidden bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${playingVideo.videoId}?autoplay=1${playingStartSeconds > 0 ? `&start=${Math.floor(playingStartSeconds)}` : ''}`}
                  title={playingTitle || playingVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
