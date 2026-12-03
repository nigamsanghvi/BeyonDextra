import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  FileText,
  Download,
  Clock,
  BarChart3,
  ListChecks,
  Loader2,
  Volume2,
  Pause,
  Play,
  Square,
  Eye,
  Headphones,
  Bookmark,
  BookmarkCheck,
  NotebookPen,
  Save,
  MessageSquare,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VideoPlayer } from '@/components/video/VideoPlayer';
import { QuizPlayer } from '@/components/quiz/QuizPlayer';
import { VoiceStudyMode } from '@/components/quiz/VoiceStudyMode';
import { SpeechDictationBar } from '@/components/accessibility/SpeechDictationBar';
import { useCourseData, Lesson, LessonResource } from '@/hooks/useCourseData';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { useToast } from '@/hooks/use-toast';
import { coursesApi } from '@/services/api';
import { triggerTextFileDownload } from '@/lib/download';

export default function LessonPlayer() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    speak,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    speakSelectedText,
    isSpeaking,
    isPaused,
    speechSupported,
  } = useAccessibility();
  const {
    course,
    lessonProgress,
    notesMap,
    loading,
    markLessonComplete,
    updateWatchTime,
    saveLessonNote,
    getCompletedLessonsCount,
    getTotalLessonsCount,
  } = useCourseData(courseId);

  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [previewResource, setPreviewResource] = useState<LessonResource | null>(null);
  const [activeTab, setActiveTab] = useState('transcript');
  const [downloadingPack, setDownloadingPack] = useState<'html' | 'txt' | 'transcript' | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [assignmentText, setAssignmentText] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (course && lessonId) {
      for (let mIdx = 0; mIdx < course.modules.length; mIdx++) {
        const module = course.modules[mIdx];
        for (let lIdx = 0; lIdx < module.lessons.length; lIdx++) {
          if (module.lessons[lIdx].id === lessonId) {
            setCurrentLesson(module.lessons[lIdx]);
            setCurrentModuleIndex(mIdx);
            setCurrentLessonIndex(lIdx);
            setPreviewResource(null);
            return;
          }
        }
      }
    }
    setCurrentLesson(null);
    setPreviewResource(null);
  }, [course, lessonId]);

  useEffect(() => {
    if (!lessonId) return;
    const saved = notesMap.get(lessonId);
    setNoteContent(saved?.content || '');
    setAssignmentText(saved?.assignmentSubmission || '');
    setIsBookmarked(Boolean(saved?.bookmarked));
  }, [lessonId, notesMap]);

  const handleProgress = (seconds: number) => {
    if (lessonId) {
      updateWatchTime(lessonId, seconds);
    }
  };

  const handleVideoComplete = async () => {
    if (lessonId) {
      const { error, xpAwarded } = await markLessonComplete(lessonId);
      if (!error) {
        toast({
          title: 'Lesson completed!',
          description: xpAwarded ? `Great job! You earned +${xpAwarded} XP.` : 'Great job! Keep up the good work.',
        });
      }
    }
  };

  const handleMarkComplete = async () => {
    if (lessonId) {
      const { error, xpAwarded } = await markLessonComplete(lessonId);
      if (error) {
        toast({
          title: 'Sign in required',
          description: error,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Lesson completed!',
          description: xpAwarded ? `You earned +${xpAwarded} XP!` : 'Great job! Keep up the good work.',
        });
      }
    }
  };

  const handleReadTranscript = () => {
    const text = [currentLesson?.textContent, currentLesson?.transcript, currentLesson?.lesson_notes]
      .filter(Boolean)
      .join('\n\n');
    if (!text) return;
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    if (!speechSupported) {
      toast({ title: 'Read aloud is unavailable in this browser.' });
      return;
    }
    speak(text, true);
  };

  const handleToggleBookmark = async () => {
    if (!lessonId) return;
    const nextVal = !isBookmarked;
    setIsBookmarked(nextVal);
    const { error } = await saveLessonNote(lessonId, { bookmarked: nextVal });
    if (error) {
      setIsBookmarked(!nextVal);
      toast({ title: 'Sign in required', description: error, variant: 'destructive' });
    } else {
      toast({ title: nextVal ? 'Lesson Bookmarked' : 'Bookmark Removed' });
    }
  };

  const handleSaveNotesAndAssignment = async () => {
    if (!lessonId) return;
    setSavingNote(true);
    const { error } = await saveLessonNote(lessonId, {
      content: noteContent,
      assignmentSubmission: assignmentText,
      bookmarked: isBookmarked,
    });
    setSavingNote(false);
    if (error) {
      toast({ title: 'Unable to Save', description: error, variant: 'destructive' });
    } else {
      toast({ title: 'Saved to MongoDB', description: 'Your lesson notes and assignment reflection are saved.' });
    }
  };

  const handleDownloadResource = (res: LessonResource) => {
    if (res.url) {
      const targetUrl =
        res.url.startsWith('/uploads/') || res.url.startsWith('/static/')
          ? `${(import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`).replace(/\/api\/?$/, '')}${res.url}`
          : res.url;
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const body = `${res.title}\n${'='.repeat(res.title.length)}\n\n${res.description || ''}\n\n${res.content || ''}`;
    triggerTextFileDownload(`${res.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`, body);
  };

  const handleDownloadStudyPack = async (mode: 'html' | 'txt' | 'transcript') => {
    if (!courseId || !lessonId) return;
    setDownloadingPack(mode);
    try {
      const res = await coursesApi.getLessonStudyPack(courseId, lessonId);
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Could not build study pack');
      }
      const pack = res.data;
      if (mode === 'html') {
        triggerTextFileDownload(`${pack.filenameBase}.html`, pack.html, 'text/html;charset=utf-8');
        toast({
          title: 'Offline Study Pack Downloaded (.html)',
          description: pack.hasCaptions
            ? 'Includes full YouTube caption transcript, chapter timestamps, notes, guides & quiz.'
            : 'Includes lesson notes, chapter timestamps, study guides & quiz.',
        });
      } else if (mode === 'txt') {
        triggerTextFileDownload(`${pack.filenameBase}.txt`, pack.txt);
        toast({
          title: 'Offline Study Pack Downloaded (.txt)',
          description: 'Plain-text study pack ready for offline reading or screen readers.',
        });
      } else {
        triggerTextFileDownload(pack.transcriptFilename, pack.transcript);
        toast({
          title: pack.hasCaptions ? 'Transcript Downloaded (.txt)' : 'Transcript Exported (.txt)',
          description: pack.hasCaptions
            ? 'Timestamped YouTube caption transcript saved.'
            : 'No YouTube captions found for this video; saved lesson reference.',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Download Failed',
        description: err.message || 'Could not generate offline study pack.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingPack(null);
    }
  };

  const navigateToLesson = (direction: 'prev' | 'next') => {
    if (!course) return;

    let newModuleIdx = currentModuleIndex;
    let newLessonIdx = currentLessonIndex;

    if (direction === 'next') {
      if (currentLessonIndex < course.modules[currentModuleIndex].lessons.length - 1) {
        newLessonIdx++;
      } else if (currentModuleIndex < course.modules.length - 1) {
        newModuleIdx++;
        newLessonIdx = 0;
      } else {
        return;
      }
    } else {
      if (currentLessonIndex > 0) {
        newLessonIdx--;
      } else if (currentModuleIndex > 0) {
        newModuleIdx--;
        newLessonIdx = course.modules[newModuleIdx].lessons.length - 1;
      } else {
        return;
      }
    }

    const newLesson = course.modules[newModuleIdx].lessons[newLessonIdx];
    navigate(`/courses/${courseId}/lessons/${newLesson.id}`);
  };

  const getAllLessons = () => {
    if (!course) return [];
    return course.modules.flatMap((m, mIdx) =>
      m.lessons.map((l, lIdx) => ({
        ...l,
        moduleIndex: mIdx,
        lessonIndex: lIdx,
        moduleTitle: m.title,
      }))
    );
  };

  if (loading) {
    return (
      <Layout hideFooter>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!course || !currentLesson) {
    return (
      <Layout hideFooter>
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">Lesson Not Found</h1>
          <Button asChild>
            <Link to={`/courses/${courseId}`}>Back to Course</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const isCompleted = lessonProgress.get(lessonId!)?.completed;
  const allLessons = getAllLessons();
  const completedCount = getCompletedLessonsCount();
  const totalCount = getTotalLessonsCount();
  const resources = currentLesson.resources || [];
  const hasNextLesson =
    currentModuleIndex < course.modules.length - 1 ||
    currentLessonIndex < course.modules[currentModuleIndex].lessons.length - 1;

  return (
    <Layout hideFooter>
      <div className="min-h-screen bg-background">
        {/* Top Navigation */}
        <div className="bg-card border-b border-border sticky top-0 z-40">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  to={`/courses/${courseId}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="sr-only sm:not-sr-only">Back to Course</span>
                </Link>
                <div>
                  <h1 className="font-semibold text-foreground">{currentLesson.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    {course.modules[currentModuleIndex]?.title}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleBookmark}
                  aria-label={isBookmarked ? 'Remove lesson bookmark' : 'Bookmark lesson'}
                  title={isBookmarked ? 'Bookmarked' : 'Bookmark this lesson'}
                >
                  {isBookmarked ? (
                    <BookmarkCheck className="w-4 h-4 text-primary" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/community?courseId=${courseId}`} className="gap-1.5">
                    <MessageSquare className="w-4 h-4" />
                    <span className="hidden sm:inline">Course Discussion</span>
                  </Link>
                </Button>
                {!isCompleted ? (
                  <Button variant="outline" size="sm" onClick={handleMarkComplete}>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Mark Complete (+50 XP)
                  </Button>
                ) : (
                  <span className="flex items-center gap-1 text-success text-sm font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Completed
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <VideoPlayer
                  key={currentLesson.id}
                  src={currentLesson.content_url || undefined}
                  title={currentLesson.title}
                  signLanguageSrc={currentLesson.sign_language_url || undefined}
                  transcript={currentLesson.transcript || ''}
                  lessonNotes={currentLesson.lesson_notes || ''}
                  durationSeconds={(currentLesson.duration_minutes || 0) * 60}
                  onProgress={handleProgress}
                  onComplete={handleVideoComplete}
                  initialTime={lessonProgress.get(lessonId!)?.watch_time_seconds || 0}
                />
              </motion.div>

              {/* Tabs Section */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="w-full flex-wrap h-auto justify-start bg-muted/50 p-1 rounded-lg gap-1">
                  <TabsTrigger value="transcript" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    {currentLesson.transcript ? 'Transcript' : 'Lesson Notes'}
                  </TabsTrigger>
                  <TabsTrigger value="resources" className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Resources ({resources.length})
                  </TabsTrigger>
                  <TabsTrigger value="notes" className="flex items-center gap-2">
                    <NotebookPen className="w-4 h-4" />
                    Notes &amp; Assignment
                  </TabsTrigger>
                  <TabsTrigger value="quiz" className="flex items-center gap-2">
                    <ListChecks className="w-4 h-4" />
                    Quiz
                  </TabsTrigger>
                  <TabsTrigger value="voice" className="flex items-center gap-2">
                    <Headphones className="w-4 h-4" />
                    Hands-Free Voice
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="transcript" className="mt-4">
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <h3 className="font-semibold">{currentLesson.transcript ? 'Lesson Transcript' : 'Lesson Notes'}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={downloadingPack !== null}
                          onClick={() => handleDownloadStudyPack('transcript')}
                        >
                          {downloadingPack === 'transcript' ? (
                            <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5 mr-2" />
                          )}
                          Transcript (.txt)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={downloadingPack !== null}
                          onClick={() => handleDownloadStudyPack('html')}
                        >
                          {downloadingPack === 'html' ? (
                            <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5 mr-2" />
                          )}
                          Offline Study Pack
                        </Button>
                        {(currentLesson.textContent || currentLesson.transcript || currentLesson.lesson_notes) && (
                          <Button variant="outline" size="sm" onClick={handleReadTranscript}>
                            {isSpeaking ? (
                              <>
                                <Square className="w-3.5 h-3.5 mr-2" /> Stop Audio
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 mr-2" /> Listen
                              </>
                            )}
                          </Button>
                        )}
                        {isSpeaking && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={isPaused ? resumeSpeaking : pauseSpeaking}
                          >
                            {isPaused ? (
                              <>
                                <Play className="w-3.5 h-3.5 mr-1" /> Resume
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5 mr-1" /> Pause
                              </>
                            )}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (!speakSelectedText()) {
                              toast({
                                title: 'Select Text First',
                                description: speechSupported
                                  ? 'Highlight any text in the lesson first, then click Read Selected.'
                                  : 'Text-to-Speech is unavailable in this browser.',
                              });
                            }
                          }}
                        >
                          Read Selected
                        </Button>
                      </div>
                    </div>
                    {currentLesson.textContent && (
                      <div className="mb-4 p-4 rounded-xl bg-muted/40 border border-border text-sm leading-relaxed">
                        <p className="font-medium text-xs uppercase text-primary mb-1.5">Lesson Guide</p>
                        {currentLesson.textContent}
                      </div>
                    )}
                    <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-line">
                      {currentLesson.transcript || currentLesson.lesson_notes || currentLesson.textContent || 'No written materials are available for this lesson.'}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="resources" className="mt-4">
                  <div className="bg-card rounded-xl p-6 border border-border space-y-6">
                    {/* Offline Study Pack Card */}
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-base flex items-center gap-2">
                          <Download className="w-4 h-4 text-primary" />
                          Offline Study Pack &amp; YouTube Transcript
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Bundles lesson notes, full YouTube caption transcript, chapter timestamps, study guides, practice quiz, and direct YouTube link for offline &amp; screen-reader study.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          disabled={downloadingPack !== null}
                          onClick={() => handleDownloadStudyPack('html')}
                        >
                          {downloadingPack === 'html' ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          Study Pack (.html)
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingPack !== null}
                          onClick={() => handleDownloadStudyPack('txt')}
                        >
                          {downloadingPack === 'txt' ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          Study Pack (.txt)
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingPack !== null}
                          onClick={() => handleDownloadStudyPack('transcript')}
                        >
                          {downloadingPack === 'transcript' ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          Transcript (.txt)
                        </Button>
                      </div>
                    </div>

                    <div>
                    <h3 className="font-semibold mb-4">Accessible Study Resources</h3>
                    {resources.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No resources available for this lesson.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {resources.map((res, idx) => (
                          <div key={res._id || idx} className="p-4 rounded-xl bg-muted/40 border border-border">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs uppercase font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded">
                                    {res.type}
                                  </span>
                                  <h4 className="font-medium">{res.title}</h4>
                                </div>
                                {res.description && (
                                  <p className="text-sm text-muted-foreground mt-1">{res.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {res.content && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      setPreviewResource(previewResource?.title === res.title ? null : res)
                                    }
                                  >
                                    <Eye className="w-3.5 h-3.5 mr-1" />
                                    {previewResource?.title === res.title ? 'Hide' : 'Read'}
                                  </Button>
                                )}
                                <Button size="sm" onClick={() => handleDownloadResource(res)}>
                                  <Download className="w-3.5 h-3.5 mr-1" />
                                  Download
                                </Button>
                              </div>
                            </div>
                            {previewResource?.title === res.title && res.content && (
                              <pre className="mt-3 p-3 rounded-lg bg-background border border-border text-xs whitespace-pre-wrap font-mono">
                                {res.content}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="mt-4">
                  <div className="bg-card rounded-xl p-6 border border-border space-y-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">Personal Lesson Notes</h3>
                        <p className="text-xs text-muted-foreground">Saved directly in your MongoDB learning profile.</p>
                      </div>
                      <Button size="sm" onClick={handleSaveNotesAndAssignment} disabled={savingNote} className="gap-1.5">
                        {savingNote ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Notes
                      </Button>
                    </div>

                    <SpeechDictationBar
                      label="Dictate Lesson Note"
                      onInsertText={(text) => setNoteContent((prev) => (prev ? `${prev}\n${text}` : text))}
                    />

                    <div>
                      <label htmlFor="lesson-notes-textarea" className="block text-sm font-medium mb-1.5">
                        Study Notes
                      </label>
                      <Textarea
                        id="lesson-notes-textarea"
                        rows={5}
                        placeholder="Write or dictate key takeaways, questions, or accessibility reminders..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                      />
                    </div>

                    <div className="pt-3 border-t border-border space-y-2">
                      <label htmlFor="lesson-assignment-textarea" className="block text-sm font-medium">
                        {currentLesson.assignmentPrompt || 'Practice Reflection / Mini-Assignment'}
                      </label>
                      <Textarea
                        id="lesson-assignment-textarea"
                        rows={3}
                        placeholder="Submit your short solution, summary, or reflection for this lesson..."
                        value={assignmentText}
                        onChange={(e) => setAssignmentText(e.target.value)}
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="quiz" className="mt-4">
                  <div className="bg-card rounded-xl p-6 border border-border space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                      <span className="text-xs text-muted-foreground">
                        Prefer screen-free or hands-free? Answer this quiz completely by voice.
                      </span>
                      <Button type="button" size="sm" variant="outline" onClick={() => setActiveTab('voice')} className="gap-1.5 flex-shrink-0">
                        <Headphones className="w-3.5 h-3.5" />
                        Hands-Free Voice Mode
                      </Button>
                    </div>
                    <QuizPlayer
                      key={lessonId}
                      courseId={courseId!}
                      lessonId={lessonId!}
                      onComplete={(passed) => {
                        if (passed) {
                          markLessonComplete(lessonId!);
                        }
                      }}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="voice" className="mt-4">
                  <VoiceStudyMode
                    key={`voice-${lessonId}`}
                    courseId={courseId!}
                    lessonId={lessonId!}
                    lessonTitle={currentLesson.title}
                    moduleTitle={course.modules[currentModuleIndex]?.title}
                    lessonSummary={currentLesson.transcript || currentLesson.lesson_notes || ''}
                    hasNextLesson={hasNextLesson}
                    onCompleteLesson={(passed) => {
                      if (passed) {
                        markLessonComplete(lessonId!);
                      }
                    }}
                    onNextLesson={() => navigateToLesson('next')}
                  />
                </TabsContent>
              </Tabs>
            </div>

            {/* Sidebar - Lesson List */}
            <div className="lg:col-span-1">
              <div className="bg-card rounded-xl border border-border sticky top-20">
                <div className="p-4 border-b border-border">
                  <h3 className="font-semibold">Course Lessons</h3>
                  <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                    <BarChart3 className="w-4 h-4" />
                    <span>
                      {completedCount} of {totalCount} completed
                    </span>
                  </div>
                  <Progress value={totalCount > 0 ? (completedCount / totalCount) * 100 : 0} className="mt-2" />
                </div>
                <div className="max-h-[60vh] overflow-y-auto">
                  {allLessons.map((lesson, idx) => {
                    const isCurrent = lesson.id === lessonId;
                    const isLessonCompleted = lessonProgress.get(lesson.id)?.completed;

                    return (
                      <Link
                        key={lesson.id}
                        to={`/courses/${courseId}/lessons/${lesson.id}`}
                        className={`flex items-start gap-3 p-4 border-b border-border last:border-b-0 transition-colors ${
                          isCurrent ? 'bg-primary/10' : 'hover:bg-muted/50'
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                            isLessonCompleted
                              ? 'bg-success text-success-foreground'
                              : isCurrent
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {isLessonCompleted ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <span className="text-xs font-medium">{idx + 1}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium text-sm ${isCurrent ? 'text-primary' : ''}`}>
                            {lesson.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            <span>{lesson.duration_minutes || 0} min</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
                <div className="p-4 border-t border-border">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      size="sm"
                      onClick={() => navigateToLesson('prev')}
                      disabled={currentModuleIndex === 0 && currentLessonIndex === 0}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      className="flex-1"
                      size="sm"
                      onClick={() => navigateToLesson('next')}
                      disabled={
                        currentModuleIndex === course.modules.length - 1 &&
                        currentLessonIndex === course.modules[currentModuleIndex].lessons.length - 1
                      }
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
