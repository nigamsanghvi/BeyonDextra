import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Search,
  MessageSquare,
  Eye,
  Pin,
  CheckCircle2,
  Plus,
  TrendingUp,
  Clock,
  Loader2,
  X,
  Send,
  ThumbsUp,
  Trash2,
  Edit,
  Flag,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { SpeechDictationBar } from '@/components/accessibility/SpeechDictationBar';
import { communityApi, coursesApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const categories = ['All', 'General', 'Technical Help', 'Study Groups', 'Accessibility', 'Career Advice'];

export default function CommunityPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [threads, setThreads] = useState<any[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    totalMembers: 0,
    totalDiscussions: 0,
    totalReplies: 0,
    topContributors: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || 'all');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [newCourseId, setNewCourseId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Report & Delete confirmation state
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Active thread modal
  const [activeThread, setActiveThread] = useState<any | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const loadStats = async () => {
    try {
      const [res, crsRes] = await Promise.all([communityApi.getStats(), coursesApi.getAll({ limit: 40 })]);
      if (res.success && res.data) {
        setStats(res.data);
      }
      if (crsRes.success && Array.isArray(crsRes.data)) {
        setCoursesList(crsRes.data);
      }
    } catch {
      // ignore
    }
  };

  const loadThreads = async () => {
    setLoading(true);
    try {
      const res = await communityApi.getThreads({
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        courseId: selectedCourseId === 'all' ? undefined : selectedCourseId,
        search: searchQuery || undefined,
        sort: sortBy === 'latest' ? undefined : sortBy,
        page,
        limit: 8,
      });
      if (res.success && Array.isArray(res.data)) {
        setThreads(res.data);
        setTotalPages(res.totalPages || 1);
      }
    } catch {
      // keep current list
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedCourseId, searchQuery, sortBy]);

  useEffect(() => {
    loadThreads();
  }, [selectedCategory, selectedCourseId, searchQuery, sortBy, page]);

  const openThreadDetail = async (thread: any) => {
    setActiveThread(thread);
    try {
      const res = await communityApi.getThreadById(thread._id);
      if (res.success && res.data) {
        setActiveThread(res.data);
        setThreads((prev) => prev.map((t) => (t._id === res.data._id ? res.data : t)));
      }
    } catch {
      // keep initial preview
    }
  };

  const openCreateModal = () => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to start a discussion.' });
      navigate('/login');
      return;
    }
    setEditingThreadId(null);
    setNewTitle('');
    setNewContent('');
    setNewCategory('General');
    setIsModalOpen(true);
  };

  const openEditModal = (thread: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingThreadId(thread._id);
    setNewTitle(thread.title);
    setNewContent(thread.content);
    setNewCategory(thread.category || 'General');
    setIsModalOpen(true);
  };

  const handleSaveThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      toast({ title: 'Validation Error', description: 'Please fill in both title and content.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingThreadId) {
        const res = await communityApi.updateThread(editingThreadId, {
          title: newTitle,
          content: newContent,
          category: newCategory,
        });
        if (res.success && res.data) {
          toast({ title: 'Updated', description: 'Discussion thread updated.' });
          setThreads((prev) => prev.map((t) => (t._id === editingThreadId ? res.data : t)));
          if (activeThread?._id === editingThreadId) setActiveThread(res.data);
        }
      } else {
        const res = await communityApi.createThread({
          title: newTitle,
          content: newContent,
          category: newCategory,
          courseId: newCourseId || undefined,
          authorAvatar: user?.avatar || '👨‍🎓',
        });
        if (res.success && res.data) {
          toast({ title: 'Published! +15 XP', description: 'Your discussion thread is live.' });
          setThreads((prev) => [res.data, ...prev]);
          refreshProfile().catch(() => {});
          loadStats();
        }
      }
      setNewTitle('');
      setNewContent('');
      setEditingThreadId(null);
      setIsModalOpen(false);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to save thread', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestDeleteThread = (threadId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDeleteTargetId(threadId);
  };

  const handleDeleteThread = async () => {
    if (!deleteTargetId) return;
    try {
      const res = await communityApi.deleteThread(deleteTargetId);
      if (res.success) {
        setThreads((prev) => prev.filter((t) => t._id !== deleteTargetId));
        if (activeThread?._id === deleteTargetId) setActiveThread(null);
        toast({ title: 'Deleted', description: 'Discussion thread removed.' });
        setDeleteTargetId(null);
        loadStats();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Could not delete thread', variant: 'destructive' });
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetId || !reportReason.trim()) return;
    try {
      const res = await communityApi.reportThread(reportTargetId, reportReason);
      if (res.success) {
        toast({ title: 'Report Submitted', description: 'Moderators have been notified for review.' });
        setReportTargetId(null);
        setReportReason('');
      }
    } catch (err: any) {
      toast({ title: 'Report Failed', description: err.message, variant: 'destructive' });
    }
  };

  const handleToggleLike = async (threadId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!user) {
      toast({ title: 'Sign in required', description: 'Sign in to upvote helpful discussions.' });
      return;
    }
    try {
      const res = await communityApi.toggleLike(threadId);
      if (res.success && res.data) {
        setThreads((prev) => prev.map((t) => (t._id === threadId ? res.data : t)));
        if (activeThread?._id === threadId) setActiveThread(res.data);
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleToggleSolve = async (threadId: string) => {
    try {
      const res = await communityApi.toggleSolve(threadId);
      if (res.success && res.data) {
        setThreads((prev) => prev.map((t) => (t._id === threadId ? res.data : t)));
        if (activeThread?._id === threadId) setActiveThread(res.data);
        toast({ title: res.data.isSolved ? 'Marked as Solved' : 'Reopened Thread' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleAddReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to post a reply.' });
      navigate('/login');
      return;
    }
    if (!replyContent.trim() || !activeThread) return;

    setIsSubmittingReply(true);
    try {
      const res = await communityApi.addReply(activeThread._id, replyContent);
      if (res.success && res.data) {
        setActiveThread(res.data);
        setThreads((prev) => prev.map((t) => (t._id === res.data._id ? res.data : t)));
        toast({ title: 'Reply posted! +10 XP', description: 'Your contribution was added to the discussion.' });
        setReplyContent('');
        refreshProfile().catch(() => {});
        loadStats();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to post reply', variant: 'destructive' });
    } finally {
      setIsSubmittingReply(false);
    }
  };

  return (
    <Layout>
      {/* Hero */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4">
              Community <span className="text-gradient">Forum</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Connect with fellow learners, share experiences, upvote solutions, and earn XP by helping peers.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <aside className="space-y-6">
              <Button className="w-full" size="lg" onClick={openCreateModal}>
                <Plus className="w-5 h-5 mr-2" />
                New Discussion
              </Button>

              {/* Categories */}
              <div className="card-elevated">
                <h3 className="font-semibold mb-4">Categories</h3>
                <nav aria-label="Forum categories">
                  <ul className="space-y-1">
                    {categories.map((category) => (
                      <li key={category}>
                        <button
                          onClick={() => setSelectedCategory(category)}
                          className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                            selectedCategory === category
                              ? 'bg-primary text-primary-foreground font-medium'
                              : 'hover:bg-muted'
                          }`}
                          aria-current={selectedCategory === category ? 'page' : undefined}
                        >
                          {category}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>

              {/* Top Contributors */}
              <div className="card-elevated">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Top Contributors</h3>
                  <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => navigate('/gamification')}>
                    Full Scoreboard
                  </Button>
                </div>
                <ul className="space-y-3">
                  {(stats.topContributors || []).map((contributor: any) => (
                    <li key={contributor._id || contributor.name} className="flex items-center gap-3">
                      <span className="text-xl">{contributor.badge}</span>
                      <span className="text-2xl">{contributor.avatar}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{contributor.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {contributor.threadsCount ?? 0} posts • {contributor.repliesCount ?? 0} replies • {(contributor.xp ?? contributor.points ?? 0).toLocaleString()} XP
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Live Community Stats */}
              <div className="card-elevated">
                <h3 className="font-semibold mb-4">Community Stats</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Members</span>
                    <span className="font-medium">{stats.totalMembers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discussions</span>
                    <span className="font-medium">{stats.totalDiscussions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Peer Replies</span>
                    <span className="font-medium">{stats.totalReplies}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Solved Topics</span>
                    <span className="font-medium">{stats.solvedThreads ?? 0}</span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Threads List */}
            <div className="lg:col-span-3">
              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search discussions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    aria-label="Search discussions"
                  />
                </div>
                <select
                  aria-label="Sort discussions"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 border border-input rounded-md bg-background text-sm"
                >
                  <option value="latest">Latest</option>
                  <option value="popular">Most Viewed</option>
                  <option value="replies">Most Replies</option>
                </select>
                <select
                  aria-label="Filter by course"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="px-3 py-2 border border-input rounded-md bg-background text-sm max-w-[200px]"
                >
                  <option value="all">All Courses</option>
                  {coursesList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <Button variant="outline" onClick={loadThreads}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <TrendingUp className="w-4 h-4 mr-2" />}
                  Refresh
                </Button>
              </div>

              {loading && (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              )}

              <div className="space-y-4" role="list" aria-label="Forum threads">
                {!loading &&
                  threads.map((thread, index) => {
                    const isOwnerOrAdmin = user && (thread.author === user.id || user.role === 'admin');
                    const likesArr = thread.likes || [];
                    const isLiked = user ? likesArr.includes(user.id) : false;

                    return (
                      <motion.article
                        key={thread._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        className="card-interactive cursor-pointer border border-border p-5 rounded-xl hover:shadow-md transition-shadow"
                        role="listitem"
                        onClick={() => openThreadDetail(thread)}
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
                            {thread.authorAvatar || '👨‍🎓'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {thread.isPinned && <Pin className="w-4 h-4 text-primary" aria-label="Pinned" />}
                                {thread.isSolved && (
                                  <span className="inline-flex items-center gap-1 text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Solved
                                  </span>
                                )}
                                <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
                                  {thread.category || 'General'}
                                </span>
                                {thread.courseTitle && (
                                  <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                                    <BookOpen className="w-3 h-3" aria-hidden="true" />
                                    {thread.courseTitle}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {user && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 text-muted-foreground hover:text-warning"
                                    aria-label="Report thread"
                                    title="Report inappropriate content"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setReportTargetId(thread._id);
                                      setReportReason('');
                                    }}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                                {isOwnerOrAdmin && (
                                  <>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      aria-label="Edit thread"
                                      onClick={(e) => openEditModal(thread, e)}
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-destructive"
                                      aria-label="Delete thread"
                                      onClick={(e) => requestDeleteThread(thread._id, e)}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>

                            <h3 className="font-semibold text-lg hover:text-primary transition-colors">
                              {thread.title}
                            </h3>
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{thread.content}</p>

                            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-muted-foreground">
                              <span>By {thread.authorName || 'Anonymous'}</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {thread.createdAt ? new Date(thread.createdAt).toLocaleDateString() : 'Recent'}
                              </span>
                              <span className="flex items-center gap-1">
                                <MessageSquare className="w-3.5 h-3.5" />
                                {thread.replies ? thread.replies.length : 0} replies
                              </span>
                              <span className="flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" />
                                {thread.views || 0} views
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleToggleLike(thread._id, e)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full transition-colors ${
                                  isLiked ? 'bg-primary/15 text-primary font-medium' : 'hover:bg-muted'
                                }`}
                                aria-label="Like discussion"
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                                {likesArr.length}
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
              </div>

              {!loading && threads.length === 0 && (
                <div className="text-center py-16">
                  <MessageSquare className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No discussions found</h3>
                  <p className="text-muted-foreground">Try adjusting your search or start a new discussion.</p>
                </div>
              )}

              {totalPages > 1 && (
                <nav aria-label="Forum pagination" className="flex items-center justify-center gap-3 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="gap-1"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* New / Edit Discussion Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-xl relative"
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute right-4 top-4 p-2 text-muted-foreground hover:text-foreground rounded-lg"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold mb-4 font-display">
                {editingThreadId ? 'Edit Discussion' : 'Start a New Discussion'}
              </h2>
              <form onSubmit={handleSaveThread} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <Input
                    required
                    placeholder="e.g., Best Practices for Screen Readers..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    {categories
                      .filter((c) => c !== 'All')
                      .map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                  </select>
                </div>
                {!editingThreadId && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Related Course (Optional)</label>
                    <select
                      className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                      value={newCourseId}
                      onChange={(e) => setNewCourseId(e.target.value)}
                    >
                      <option value="">General Platform Discussion</option>
                      {coursesList.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <SpeechDictationBar
                  label="Dictate Post"
                  onInsertText={(spoken) => setNewContent((prev) => (prev ? `${prev} ${spoken}` : spoken))}
                />
                <div>
                  <label className="block text-sm font-medium mb-1">Question or Discussion Details</label>
                  <Textarea
                    required
                    rows={4}
                    placeholder="Describe your question or share your learning insight in detail..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    {editingThreadId ? 'Save Changes' : 'Post Discussion'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Active Discussion Detail & Reply Modal */}
      <AnimatePresence>
        {activeThread && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-border p-6 shadow-xl relative"
            >
              <button
                onClick={() => setActiveThread(null)}
                className="absolute right-4 top-4 p-2 text-muted-foreground hover:text-foreground rounded-lg"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
                  {activeThread.category || 'General'}
                </span>
                {activeThread.isSolved && (
                  <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Solved
                  </span>
                )}
                {user && (activeThread.author === user.id || user.role === 'admin') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => handleToggleSolve(activeThread._id)}
                  >
                    {activeThread.isSolved ? 'Mark Unsolved' : 'Mark Solved'}
                  </Button>
                )}
              </div>

              <h2 className="text-2xl font-bold font-display mb-2">{activeThread.title}</h2>
              <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4 pb-4 border-b border-border">
                <span>By {activeThread.authorName}</span>
                <span>•</span>
                <span>
                  {activeThread.createdAt ? new Date(activeThread.createdAt).toLocaleDateString() : 'Recently'}
                </span>
                <span>•</span>
                <span>{activeThread.views || 0} views</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto h-7"
                  onClick={() => handleToggleLike(activeThread._id)}
                >
                  <ThumbsUp className="w-3.5 h-3.5 mr-1" />
                  {(activeThread.likes || []).length}
                </Button>
              </div>

              <div className="text-foreground leading-relaxed mb-6 whitespace-pre-wrap">{activeThread.content}</div>

              {/* Replies Section */}
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary" />
                  Replies ({activeThread.replies ? activeThread.replies.length : 0})
                </h3>

                <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
                  {(activeThread.replies || []).map((reply: any, rIdx: number) => (
                    <div key={reply._id || rIdx} className="bg-muted/40 p-4 rounded-xl border border-border/50">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm flex items-center gap-2">
                          <span>{reply.authorAvatar || '👤'}</span>
                          {reply.authorName || 'Contributor'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {reply.createdAt ? new Date(reply.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 mt-1">{reply.content}</p>
                    </div>
                  ))}

                  {(!activeThread.replies || activeThread.replies.length === 0) && (
                    <p className="text-sm text-muted-foreground italic py-2">
                      No replies yet. Be the first to share an answer!
                    </p>
                  )}
                </div>

                {/* Add Reply Form */}
                <div className="space-y-3">
                  <SpeechDictationBar
                    label="Dictate Reply"
                    onInsertText={(spoken) => setReplyContent((prev) => (prev ? `${prev} ${spoken}` : spoken))}
                  />
                  <form onSubmit={handleAddReply} className="flex gap-2">
                    <Input
                      placeholder={user ? 'Write a helpful, accessible reply...' : 'Sign in to write a reply...'}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      className="flex-1"
                    />
                    <Button type="submit" disabled={isSubmittingReply}>
                      {isSubmittingReply ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Reply
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Content Dialog */}
      {reportTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Report inappropriate content"
        >
          <div className="bg-card w-full max-w-md rounded-2xl border border-border p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold">Report Inappropriate Content</h2>
            <p className="text-sm text-muted-foreground">
              Tell moderators why this discussion should be reviewed.
            </p>
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <Textarea
                required
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Spam, harassment, accessibility barrier, or misleading content..."
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReportTargetId(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive">
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={Boolean(deleteTargetId)} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Discussion?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove your discussion thread and its replies from MongoDB.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteThread} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
