import React, { useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  Trophy,
  Target,
  Play,
  CheckCircle2,
  ChevronRight,
  Calendar,
  Loader2,
  Star,
  Zap,
  Flame,
  Award,
  X,
  Sparkles,
  History,
  Compass,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { userApi, platformApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const badgeIcons: Record<string, any> = {
  Star,
  Zap,
  Flame,
  Trophy,
  Award,
  Target,
};

export default function DashboardPage() {
  const { user, profile, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [gamification, setGamification] = useState<any>(null);
  const [insights, setInsights] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [rsvpLoadingId, setRsvpLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [enrRes, gamRes, evRes, insRes] = await Promise.all([
        userApi.getEnrollments(),
        userApi.getGamification(),
        platformApi.getEvents(),
        userApi.getDashboardInsights(),
      ]);
      if (enrRes.success) setEnrollments(enrRes.data || []);
      if (gamRes.success) setGamification(gamRes.data || null);
      if (evRes.success) setEvents(evRes.data || []);
      if (insRes.success) setInsights(insRes.data || null);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboard();
    }
  }, [user?.id]);

  const handleRsvp = async (eventId: string) => {
    setRsvpLoadingId(eventId);
    try {
      const res = await platformApi.toggleEventRsvp(eventId);
      if (res.success && res.data) {
        setEvents((prev) => prev.map((ev) => (ev._id === eventId ? res.data : ev)));
        toast({
          title: res.rsvped ? 'RSVP Confirmed!' : 'RSVP Cancelled',
          description: res.rsvped
            ? 'We have reserved your accessible seat with captions & interpreter support.'
            : 'You have been removed from the attendee list.',
        });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Could not update RSVP', variant: 'destructive' });
    } finally {
      setRsvpLoadingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) return null;

  const totalWatchSeconds = enrollments.reduce((sum, e) => sum + (e.totalWatchSeconds || 0), 0);
  const learningHoursLabel =
    totalWatchSeconds >= 3600
      ? `${Math.round((totalWatchSeconds / 3600) * 10) / 10}h`
      : `${Math.round(totalWatchSeconds / 60)}m`;

  const currentXp = gamification?.stats?.xp ?? profile?.xp ?? 0;
  const currentLevel = gamification?.stats?.level ?? profile?.level ?? 1;
  const xpToNextLevel = gamification?.stats?.xpToNextLevel ?? currentLevel * 250;
  const xpFloor = (currentLevel - 1) * 250;
  const progressPercent = Math.min(100, Math.max(0, Math.round(((currentXp - xpFloor) / Math.max(1, xpToNextLevel - xpFloor)) * 100)));
  const badges = gamification?.badges || [];
  const earnedBadgesCount = badges.filter((b: any) => b.earned).length;

  return (
    <Layout>
      <div className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Welcome Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h1 className="text-3xl sm:text-4xl font-display font-bold mb-2">
                Welcome back, <span className="text-gradient">{profile?.full_name || user.name}</span>!
              </h1>
              <p className="text-muted-foreground">Continue your learning journey where you left off.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link to="/profile">My Profile</Link>
              </Button>
              <Button asChild>
                <Link to="/courses">Explore Courses</Link>
              </Button>
            </div>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Stats Row */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-4"
              >
                <div className="card-elevated text-center">
                  <BookOpen className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-2xl font-bold">{enrollments.length}</p>
                  <p className="text-sm text-muted-foreground">Active Courses</p>
                </div>
                <div className="card-elevated text-center">
                  <Clock className="w-8 h-8 text-secondary mx-auto mb-2" />
                  <p className="text-2xl font-bold">{learningHoursLabel}</p>
                  <p className="text-sm text-muted-foreground">Learning Time</p>
                </div>
                <div className="card-elevated text-center">
                  <Trophy className="w-8 h-8 text-accent mx-auto mb-2" />
                  <p className="text-2xl font-bold">{earnedBadgesCount}</p>
                  <p className="text-sm text-muted-foreground">Badges Earned</p>
                </div>
                <div className="card-elevated text-center">
                  <Target className="w-8 h-8 text-success mx-auto mb-2" />
                  <p className="text-2xl font-bold">{gamification?.stats?.streak ?? profile?.streak_days ?? 1}</p>
                  <p className="text-sm text-muted-foreground">Day Streak</p>
                </div>
              </motion.div>

              {/* Continue Learning */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                aria-labelledby="continue-learning"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 id="continue-learning" className="text-xl font-semibold">
                    Continue Learning
                  </h2>
                  <Link to="/courses" className="text-primary hover:underline text-sm">
                    Browse all courses
                  </Link>
                </div>

                {enrollments.length === 0 ? (
                  <div className="card-elevated text-center py-10">
                    <BookOpen className="w-12 h-12 text-primary/40 mx-auto mb-3" />
                    <h3 className="font-semibold text-lg mb-1">No enrolled courses yet</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Enroll in any inclusive course to track lessons, earn XP, and unlock certificates.
                    </p>
                    <Button asChild>
                      <Link to="/courses">Browse Courses</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {enrollments.map((course) => {
                      const resumeId = course.lastAccessedLessonId || course.nextLessonId;
                      const lessonLink = resumeId
                        ? `/courses/${course.courseId}/lessons/${resumeId}`
                        : `/courses/${course.courseId}`;

                      return (
                        <article key={course._id} className="card-elevated group">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                            <div className="w-16 h-16 rounded-lg bg-primary/10 overflow-hidden flex items-center justify-center flex-shrink-0">
                              {course.thumbnail ? (
                                <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
                              ) : (
                                <BookOpen className="w-8 h-8 text-primary" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold group-hover:text-primary transition-colors">
                                {course.title}
                              </h3>
                              <p className="text-sm text-muted-foreground mb-3">
                                By {course.instructorName} • Next: {course.nextLessonTitle}
                              </p>
                              <div className="flex items-center gap-4">
                                <div className="flex-1">
                                  <div className="progress-bar">
                                    <div
                                      className="progress-fill"
                                      style={{ width: `${course.progress}%` }}
                                      role="progressbar"
                                      aria-valuenow={course.progress}
                                      aria-valuemin={0}
                                      aria-valuemax={100}
                                    />
                                  </div>
                                </div>
                                <span className="text-sm font-medium">{course.progress}%</span>
                              </div>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                              <Link to={lessonLink}>
                                <Play className="w-4 h-4 mr-1" />
                                {course.progress === 100 ? 'Review' : 'Continue'}
                              </Link>
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </motion.section>

              {/* Achievements */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                aria-labelledby="achievements"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 id="achievements" className="text-xl font-semibold">
                    Achievements
                  </h2>
                  <Link to="/gamification" className="text-primary hover:underline text-sm">
                    View Rewards & Leaderboard
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                  {badges.map((achievement: any) => {
                    const IconComp = badgeIcons[achievement.icon] || Star;
                    return (
                      <div
                        key={achievement.id}
                        className={`card-elevated text-center ${!achievement.earned ? 'opacity-50' : ''}`}
                      >
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                          <IconComp className="w-5 h-5 text-primary" />
                        </div>
                        <p className="font-medium text-xs">{achievement.name}</p>
                        {achievement.earned && <CheckCircle2 className="w-4 h-4 text-success mx-auto mt-2" />}
                      </div>
                    );
                  })}
                </div>
              </motion.section>

              {/* Recommended Courses Based on History & Career Interests */}
              {insights?.recommendations && insights.recommendations.length > 0 && (
                <section aria-labelledby="recommended-courses" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 id="recommended-courses" className="text-xl font-semibold flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
                      Recommended for Your Goals
                    </h2>
                    <Link to="/careers" className="text-primary hover:underline text-sm flex items-center gap-1">
                      <Compass className="w-4 h-4" /> Edit Career Interests
                    </Link>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {insights.recommendations.slice(0, 4).map((rec: any) => (
                      <article key={rec._id} className="card-elevated flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="badge-primary text-xs">{rec.category}</span>
                            <span className="text-xs capitalize text-muted-foreground">{rec.level}</span>
                          </div>
                          <h3 className="font-semibold">{rec.title}</h3>
                          <p className="text-xs text-primary mt-1">{rec.reason}</p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/courses/${rec._id}`}>Explore Course</Link>
                        </Button>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Recent Lesson Activity & Quiz History */}
              {(insights?.recentlyAccessed?.length > 0 || insights?.quizHistory?.length > 0) && (
                <section className="grid sm:grid-cols-2 gap-6" aria-label="Recent learning activity">
                  <div className="card-elevated space-y-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <History className="w-4 h-4 text-primary" aria-hidden="true" />
                      Recently Accessed Lessons
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Completed {insights?.completedLessonsTotal || 0} • Pending {insights?.pendingLessonsTotal || 0} lessons
                    </p>
                    <div className="space-y-2">
                      {(insights?.recentlyAccessed || []).slice(0, 4).map((item: any) => (
                        <Link
                          key={`${item.courseId}-${item.lessonId}`}
                          to={`/courses/${item.courseId}/lessons/${item.lessonId}`}
                          className="block p-2.5 rounded-lg bg-muted/40 hover:bg-muted transition-colors"
                        >
                          <p className="font-medium text-sm truncate">{item.lessonTitle}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {item.courseTitle} • {item.progress}% complete
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="card-elevated space-y-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Award className="w-4 h-4 text-warning" aria-hidden="true" />
                      Recent Quiz Scores
                    </h3>
                    {(insights?.quizHistory || []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">No quizzes attempted yet. Take a lesson quiz to see scores here.</p>
                    ) : (
                      <div className="space-y-2">
                        {(insights?.quizHistory || []).slice(0, 4).map((q: any) => (
                          <div
                            key={q.id}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-xs"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="font-medium truncate">{q.lessonTitle}</p>
                              <p className="text-muted-foreground truncate">{q.courseTitle}</p>
                            </div>
                            <span className={q.passed ? 'text-success font-semibold flex-shrink-0' : 'text-destructive font-semibold flex-shrink-0'}>
                              {q.score}/{q.maxScore} ({q.percentage}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-8">
              {/* XP Progress */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="card-elevated"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Level Progress</h3>
                  <span className="badge-primary">Level {currentLevel}</span>
                </div>
                <div className="progress-bar mb-2">
                  <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {currentXp.toLocaleString()} / {xpToNextLevel.toLocaleString()} XP
                </p>
              </motion.div>

              {/* Upcoming Events */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="card-elevated"
              >
                <h3 className="font-semibold mb-4">Upcoming Events</h3>
                <div className="space-y-4">
                  {events.slice(0, 2).map((event) => {
                    const isAttending = (event.attendees || []).some((id: string) => id === user.id);
                    return (
                      <div key={event._id} className="p-3 rounded-lg bg-muted/40 border border-border/60">
                        <div className="flex items-start gap-3">
                          <Calendar className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm">{event.title}</p>
                            <p className="text-xs text-muted-foreground">{event.dateLabel}</p>
                            <p className="text-xs text-muted-foreground">By {event.instructor}</p>
                          </div>
                        </div>
                        <Button
                          variant={isAttending ? 'secondary' : 'outline'}
                          size="sm"
                          className="w-full mt-3"
                          disabled={rsvpLoadingId === event._id}
                          onClick={() => handleRsvp(event._id)}
                        >
                          {isAttending ? 'Going (Cancel RSVP)' : 'RSVP Free'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
                <Button variant="outline" size="sm" className="w-full mt-4" onClick={() => setEventsModalOpen(true)}>
                  View All Events ({events.length})
                </Button>
              </motion.div>

              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="card-elevated"
              >
                <h3 className="font-semibold mb-4">Quick Actions</h3>
                <div className="space-y-2">
                  <Link to="/courses" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <span>Browse Courses</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <Link to="/ai-chat" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <span>Ask AI Tutor</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <Link to="/community" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <span>Visit Community</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <Link to="/gamification" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <span>Rewards & Leaderboard</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <Link to="/settings" className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                    <span>Accessibility Settings</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* All Events Modal */}
      <AnimatePresence>
        {eventsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 relative"
            >
              <button
                onClick={() => setEventsModalOpen(false)}
                className="absolute right-4 top-4 p-2 rounded-lg hover:bg-muted"
                aria-label="Close events dialog"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold font-display mb-4">Upcoming Inclusive Events</h2>
              <div className="space-y-4">
                {events.map((event) => {
                  const isAttending = (event.attendees || []).some((id: string) => id === user.id);
                  return (
                    <div key={event._id} className="p-4 rounded-xl bg-muted/40 border border-border">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                            {event.category}
                          </span>
                          <h3 className="font-semibold mt-2">{event.title}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {event.dateLabel} • Instructor: {event.instructor} • {(event.attendees || []).length} attending
                          </p>
                          {event.accessibilitySupport?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {event.accessibilitySupport.map((s: string) => (
                                <span key={s} className="text-xs bg-background border border-border px-2 py-0.5 rounded">
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant={isAttending ? 'secondary' : 'default'}
                          disabled={rsvpLoadingId === event._id}
                          onClick={() => handleRsvp(event._id)}
                        >
                          {isAttending ? 'Attending' : 'RSVP'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
