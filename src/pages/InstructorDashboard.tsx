import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  Plus,
  Edit,
  Trash2,
  Upload,
  Eye,
  Loader2,
  GraduationCap,
  FileText,
  HandMetal,
  ListChecks,
  Save,
  X,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface QuestionDraft {
  question_text: string;
  question_type: 'multiple_choice' | 'multiple_select' | 'true_false';
  explanation: string;
  options: { text: string; is_correct: boolean }[];
}

interface LessonDraft {
  title: string;
  type: 'video' | 'text' | 'audio' | 'quiz' | 'interactive';
  duration: string;
  content_url: string;
  sign_language_url: string;
  transcript: string;
  textContent: string;
  assignmentPrompt: string;
  hasSignLanguage: boolean;
  hasTranscript: boolean;
  resources: { title: string; type: 'pdf' | 'guide' | 'code' | 'checklist'; description: string; url: string; content: string }[];
  quizQuestions: QuestionDraft[];
}

const emptyLesson = (): LessonDraft => ({
  title: '',
  type: 'video',
  duration: '12 min',
  content_url: '',
  sign_language_url: '',
  transcript: '',
  textContent: '',
  assignmentPrompt: '',
  hasSignLanguage: false,
  hasTranscript: true,
  resources: [],
  quizQuestions: [
    {
      question_text: 'Sample Knowledge Check Question',
      question_type: 'multiple_choice',
      explanation: 'Clear explanation for learners.',
      options: [
        { text: 'Correct Option', is_correct: true },
        { text: 'Distractor Option', is_correct: false },
      ],
    },
  ],
});

export default function InstructorDashboard() {
  const { user, role, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('courses');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [savingCourse, setSavingCourse] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [duration, setDuration] = useState('4 weeks');
  const [thumbnail, setThumbnail] = useState('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60');
  const [skillTagsInput, setSkillTagsInput] = useState('Accessibility, HTML, CSS');
  const [isPublished, setIsPublished] = useState(true);

  const [moduleTitle, setModuleTitle] = useState('Module 1: Core Concepts');
  const [lessonsDraft, setLessonsDraft] = useState<LessonDraft[]>([emptyLesson()]);

  const [selectedRosterCourseId, setSelectedRosterCourseId] = useState<string>('');
  const [students, setStudents] = useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  useEffect(() => {
    if (!isLoading && (!user || (role !== 'instructor' && role !== 'admin'))) {
      navigate('/dashboard');
    }
  }, [user, role, isLoading, navigate]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await coursesApi.getInstructorMine();
      if (res.success) {
        const list = res.data || [];
        setCourses(list);
        if (list.length > 0 && !selectedRosterCourseId) {
          setSelectedRosterCourseId(list[0]._id);
        }
      }
    } catch (err: any) {
      toast({ title: 'Could not load courses', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && (role === 'instructor' || role === 'admin')) {
      loadCourses();
    }
  }, [user?.id, role]);

  useEffect(() => {
    if (!selectedRosterCourseId || activeTab !== 'students') return;
    setStudentsLoading(true);
    coursesApi
      .getStudents(selectedRosterCourseId)
      .then((res) => {
        if (res.success) setStudents(res.data || []);
      })
      .catch(() => setStudents([]))
      .finally(() => setStudentsLoading(false));
  }, [selectedRosterCourseId, activeTab]);

  const openCreateModal = () => {
    setEditingCourseId(null);
    setTitle('');
    setDescription('');
    setCategory('Web Development');
    setLevel('beginner');
    setDuration('4 weeks');
    setThumbnail('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60');
    setSkillTagsInput('Accessibility, Frontend');
    setIsPublished(true);
    setModuleTitle('Module 1: Foundations');
    setLessonsDraft([emptyLesson()]);
    setEditorOpen(true);
  };

  const openEditModal = async (courseId: string) => {
    try {
      const res = await coursesApi.getForManage(courseId);
      if (!res.success || !res.data) return;
      const c = res.data;
      setEditingCourseId(c._id);
      setTitle(c.title || '');
      setDescription(c.description || '');
      setCategory(c.category || 'Web Development');
      setLevel(c.level || 'beginner');
      setDuration(c.duration || '4 weeks');
      setThumbnail(c.thumbnail || '');
      setSkillTagsInput((c.skillTags || []).join(', '));
      setIsPublished(c.isPublished !== false);
      const firstMod = c.modules?.[0];
      setModuleTitle(firstMod?.title || 'Module 1: Core Concepts');

      const mappedLessons: LessonDraft[] = (firstMod?.lessons || []).map((l: any) => ({
        title: l.title || '',
        type: l.type || 'video',
        duration: l.duration || '12 min',
        content_url: l.content_url || '',
        sign_language_url: l.sign_language_url || '',
        transcript: l.transcript || '',
        textContent: l.textContent || l.lesson_notes || '',
        assignmentPrompt: l.assignmentPrompt || '',
        hasSignLanguage: Boolean(l.sign_language_url),
        hasTranscript: Boolean(l.transcript),
        resources: (l.resources || []).map((r: any) => ({
          title: r.title || '',
          type: r.type || 'guide',
          description: r.description || '',
          url: r.url || '',
          content: r.content || '',
        })),
        quizQuestions: (l.quiz?.questions || []).map((q: any) => ({
          question_text: q.question_text || '',
          question_type: q.question_type || 'multiple_choice',
          explanation: q.explanation || '',
          options: (q.options || []).map((o: any) => ({
            text: o.text || '',
            is_correct: Boolean(o.is_correct),
          })),
        })),
      }));
      setLessonsDraft(mappedLessons.length > 0 ? mappedLessons : [emptyLesson()]);
      setEditorOpen(true);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleFileUpload = async (
    file: File,
    lessonIdx: number,
    target: 'video' | 'sign' | 'resource'
  ) => {
    const key = `${lessonIdx}-${target}`;
    setUploadingField(key);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await coursesApi.uploadMedia(file.name, dataUrl);
      if (res.success && res.data?.url) {
        setLessonsDraft((prev) =>
          prev.map((l, idx) => {
            if (idx !== lessonIdx) return l;
            if (target === 'video') return { ...l, content_url: res.data.url };
            if (target === 'sign') return { ...l, sign_language_url: res.data.url, hasSignLanguage: true };
            return {
              ...l,
              resources: [
                ...l.resources,
                {
                  title: file.name,
                  type: file.name.endsWith('.pdf') ? 'pdf' : 'guide',
                  description: 'Uploaded instructor learning document',
                  url: res.data.url,
                  content: '',
                },
              ],
            };
          })
        );
        toast({ title: 'Uploaded!', description: `${file.name} uploaded and attached.` });
      }
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message || 'Max size is 20MB.', variant: 'destructive' });
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast({ title: 'Validation Error', description: 'Course title and description are required.', variant: 'destructive' });
      return;
    }

    const cleanLessons = lessonsDraft
      .filter((l) => l.title.trim())
      .map((l, idx) => {
        const validQuestions = l.quizQuestions
          .filter((q) => q.question_text.trim() && q.options.filter((o) => o.text.trim()).length >= 2)
          .map((q) => ({
            question_text: q.question_text.trim(),
            question_type: q.question_type,
            explanation: q.explanation.trim(),
            points: 1,
            options: q.options
              .filter((o) => o.text.trim())
              .map((o) => ({ text: o.text.trim(), is_correct: Boolean(o.is_correct) })),
          }));

        return {
          title: l.title.trim(),
          type: l.type,
          duration: l.duration || '12 min',
          content_url: l.content_url.trim(),
          sign_language_url: l.sign_language_url.trim(),
          transcript: l.transcript.trim(),
          textContent: l.textContent.trim(),
          lesson_notes: l.textContent.trim(),
          assignmentPrompt: l.assignmentPrompt.trim(),
          hasSignLanguage: Boolean(l.sign_language_url.trim()),
          hasTranscript: Boolean(l.transcript.trim()),
          order: idx,
          resources: l.resources.filter((r) => r.title.trim()),
          quiz:
            validQuestions.length > 0
              ? {
                  title: `${l.title.trim()} Knowledge Check`,
                  passing_score: 70,
                  questions: validQuestions,
                }
              : null,
        };
      });

    if (cleanLessons.length === 0) {
      toast({ title: 'Add at least 1 lesson', description: 'Provide a title for at least one lesson.', variant: 'destructive' });
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      level,
      duration,
      thumbnail,
      isPublished,
      skillTags: skillTagsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      modules: [
        {
          title: moduleTitle.trim() || 'Module 1: Core Concepts',
          order: 0,
          lessons: cleanLessons,
        },
      ],
    };

    setSavingCourse(true);
    try {
      const res = editingCourseId
        ? await coursesApi.update(editingCourseId, payload)
        : await coursesApi.create(payload);

      if (res.success) {
        toast({
          title: editingCourseId ? 'Course Updated' : 'Course Created',
          description: isPublished ? 'Course is published for students.' : 'Saved as draft.',
        });
        setEditorOpen(false);
        await loadCourses();
      }
    } catch (err: any) {
      toast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSavingCourse(false);
    }
  };

  const confirmDeleteCourse = async () => {
    if (!deleteTarget) return;
    try {
      const res = await coursesApi.delete(deleteTarget._id);
      if (res.success) {
        toast({ title: 'Course Deleted', description: `"${deleteTarget.title}" has been removed.` });
        setDeleteTarget(null);
        await loadCourses();
      }
    } catch (err: any) {
      toast({ title: 'Delete Failed', description: err.message, variant: 'destructive' });
    }
  };

  const togglePublish = async (course: any) => {
    try {
      const res = await coursesApi.update(course._id, { isPublished: course.isPublished === false });
      if (res.success) {
        toast({ title: course.isPublished === false ? 'Course Published' : 'Moved to Draft' });
        await loadCourses();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  if (isLoading || loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const totalStudents = courses.reduce((sum, c) => sum + (c.actualStudents || c.enrolledCount || 0), 0);
  const publishedCount = courses.filter((c) => c.isPublished !== false).length;

  return (
    <Layout>
      <div className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <span className="badge-primary mb-2 inline-flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                Instructor Studio
              </span>
              <h1 className="text-3xl font-display font-bold">Course &amp; Accessibility Studio</h1>
              <p className="text-muted-foreground">
                Create accessible courses, upload sign language videos, add quizzes, and track student progress.
              </p>
            </div>
            <Button onClick={openCreateModal} className="gap-2">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create New Course
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="card-elevated flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10 text-primary">
                <BookOpen className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold">{courses.length}</p>
                <p className="text-sm text-muted-foreground">Managed Courses ({publishedCount} Published)</p>
              </div>
            </div>
            <div className="card-elevated flex items-center gap-4">
              <div className="p-3 rounded-xl bg-success/10 text-success">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalStudents}</p>
                <p className="text-sm text-muted-foreground">Enrolled Students</p>
              </div>
            </div>
            <div className="card-elevated flex items-center gap-4">
              <div className="p-3 rounded-xl bg-secondary/20 text-secondary-foreground">
                <HandMetal className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold">Sign &amp; Captions</p>
                <p className="text-sm text-muted-foreground">Video Upload &amp; Transcript Ready</p>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList>
              <TabsTrigger value="courses">My Courses</TabsTrigger>
              <TabsTrigger value="students">Enrolled Students &amp; Progress</TabsTrigger>
            </TabsList>

            <TabsContent value="courses">
              {courses.length === 0 ? (
                <div className="card-elevated text-center py-12">
                  <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <h2 className="text-xl font-bold mb-2">No Courses Yet</h2>
                  <p className="text-muted-foreground mb-6">
                    Start by creating your first inclusive course with captions, sign language videos, and quizzes.
                  </p>
                  <Button onClick={openCreateModal}>Create First Course</Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {courses.map((course) => {
                    const lessonCount = (course.modules || []).reduce(
                      (s: number, m: any) => s + (m.lessons?.length || 0),
                      0
                    );
                    const published = course.isPublished !== false;

                    return (
                      <div key={course._id} className="card-elevated flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="badge-primary text-xs">{course.category}</span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                published ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {published ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <h2 className="font-bold text-lg mb-1">{course.title}</h2>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {course.description}
                          </p>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>Level: <span className="capitalize font-medium text-foreground">{course.level}</span> • {lessonCount} lessons</p>
                            <p>Students enrolled: <span className="font-medium text-foreground">{course.actualStudents ?? course.enrolledCount ?? 0}</span> (Avg progress: {course.avgProgress || 0}%)</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(course._id)} className="gap-1">
                            <Edit className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => togglePublish(course)}>
                            {published ? 'Unpublish' : 'Publish'}
                          </Button>
                          <Button size="sm" variant="ghost" asChild>
                            <Link to={`/courses/${course._id}`} aria-label={`Preview ${course.title}`}>
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive ml-auto"
                            onClick={() => setDeleteTarget(course)}
                            aria-label={`Delete ${course.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="students">
              <div className="card-elevated space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold">Student Progress &amp; Roster</h2>
                    <p className="text-sm text-muted-foreground">
                      Monitor completion rates and quiz engagement across your courses.
                    </p>
                  </div>
                  <select
                    value={selectedRosterCourseId}
                    onChange={(e) => setSelectedRosterCourseId(e.target.value)}
                    className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    aria-label="Select course to view enrolled students"
                  >
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                {studentsLoading ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : students.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No students are enrolled in this course yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {students.map((st) => (
                      <div
                        key={st.enrollmentId}
                        className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-semibold">{st.name}</p>
                          <p className="text-xs text-muted-foreground">{st.email}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Lessons: {st.completedLessonsCount}/{st.totalLessonsCount} • Quizzes passed: {st.passedQuizzesCount}
                          </p>
                        </div>
                        <div className="w-full sm:w-56">
                          <div className="flex justify-between text-xs mb-1">
                            <span>Completion</span>
                            <span className="font-semibold">{st.progress}%</span>
                          </div>
                          <Progress value={st.progress} className="h-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCourseId ? 'Edit Course' : 'Create New Course'}
        >
          <div className="bg-card border border-border rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between sticky top-0 bg-card pb-3 border-b border-border z-10">
              <h2 className="text-xl font-bold">
                {editingCourseId ? 'Edit Course Content' : 'Create Accessible Course'}
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setEditorOpen(false)} aria-label="Close modal">
                <X className="w-5 h-5" />
              </Button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="c-title" className="block text-sm font-medium mb-1">Course Title</label>
                  <Input id="c-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Accessible Python Foundations" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="c-desc" className="block text-sm font-medium mb-1">Description</label>
                  <Textarea id="c-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="c-cat" className="block text-sm font-medium mb-1">Category</label>
                  <select id="c-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm">
                    <option value="Web Development">Web Development</option>
                    <option value="Programming">Programming</option>
                    <option value="Design & UX">Design &amp; UX</option>
                    <option value="STEM">STEM</option>
                    <option value="Accessibility">Accessibility</option>
                    <option value="Career Skills">Career Skills</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-lvl" className="block text-sm font-medium mb-1">Difficulty Level</label>
                  <select id="c-lvl" value={level} onChange={(e) => setLevel(e.target.value as any)} className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-dur" className="block text-sm font-medium mb-1">Duration</label>
                  <Input id="c-dur" value={duration} onChange={(e) => setDuration(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="c-tags" className="block text-sm font-medium mb-1">Skill Tags (comma-separated)</label>
                  <Input id="c-tags" value={skillTagsInput} onChange={(e) => setSkillTagsInput(e.target.value)} />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between p-3 rounded-xl bg-muted/40">
                  <div>
                    <p className="font-medium text-sm">Publish Course Immediately</p>
                    <p className="text-xs text-muted-foreground">Unpublished drafts remain hidden from students.</p>
                  </div>
                  <Switch checked={isPublished} onCheckedChange={setIsPublished} aria-label="Publish course" />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <div className="flex-1 max-w-md">
                    <label htmlFor="mod-title" className="block text-sm font-medium mb-1">Module Title</label>
                    <Input id="mod-title" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setLessonsDraft((prev) => [...prev, emptyLesson()])}
                    className="gap-1 mt-6"
                  >
                    <Plus className="w-4 h-4" /> Add Lesson
                  </Button>
                </div>

                {lessonsDraft.map((lesson, lIdx) => (
                  <div key={lIdx} className="p-4 rounded-xl border border-border bg-muted/20 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" />
                        Lesson {lIdx + 1}
                      </h3>
                      {lessonsDraft.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setLessonsDraft((prev) => prev.filter((_, i) => i !== lIdx))}
                        >
                          Remove Lesson
                        </Button>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium mb-1">Lesson Title</label>
                        <Input
                          value={lesson.title}
                          onChange={(e) =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) => (i === lIdx ? { ...item, title: e.target.value } : item))
                            )
                          }
                          placeholder="e.g. Semantic Landmarks & ARIA"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Type</label>
                        <select
                          value={lesson.type}
                          onChange={(e) =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) => (i === lIdx ? { ...item, type: e.target.value as any } : item))
                            )
                          }
                          className="w-full h-10 rounded-lg border border-input bg-background px-2 text-xs"
                        >
                          <option value="video">Video + Transcript</option>
                          <option value="text">Text Material</option>
                          <option value="audio">Audio Lesson</option>
                          <option value="quiz">Assessment Quiz</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Lesson Video URL (YouTube or MP4)</label>
                        <div className="flex gap-2">
                          <Input
                            value={lesson.content_url}
                            onChange={(e) =>
                              setLessonsDraft((prev) =>
                                prev.map((item, i) => (i === lIdx ? { ...item, content_url: e.target.value } : item))
                              )
                            }
                            placeholder="https://www.youtube.com/watch?v=... or upload"
                          />
                          <label className="inline-flex items-center gap-1 px-2.5 h-10 rounded-lg border border-input bg-background text-xs cursor-pointer hover:bg-muted">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingField === `${lIdx}-video` ? '...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="video/*"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(file, lIdx, 'video');
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Sign Language Video URL or Upload (.mp4/.webm)
                        </label>
                        <div className="flex gap-2">
                          <Input
                            value={lesson.sign_language_url}
                            onChange={(e) =>
                              setLessonsDraft((prev) =>
                                prev.map((item, i) =>
                                  i === lIdx ? { ...item, sign_language_url: e.target.value } : item
                                )
                              )
                            }
                            placeholder="/uploads/sign-video.mp4 or URL"
                          />
                          <label className="inline-flex items-center gap-1 px-2.5 h-10 rounded-lg border border-input bg-background text-xs cursor-pointer hover:bg-muted">
                            <HandMetal className="w-3.5 h-3.5 text-primary" />
                            <span>{uploadingField === `${lIdx}-sign` ? '...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="video/*"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(file, lIdx, 'sign');
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Text Learning Material</label>
                        <Textarea
                          rows={2}
                          value={lesson.textContent}
                          onChange={(e) =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) => (i === lIdx ? { ...item, textContent: e.target.value } : item))
                            )
                          }
                          placeholder="Structured written explanation..."
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Captions / Full Transcript</label>
                        <Textarea
                          rows={2}
                          value={lesson.transcript}
                          onChange={(e) =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) => (i === lIdx ? { ...item, transcript: e.target.value } : item))
                            )
                          }
                          placeholder="Full transcript for screen readers & TTS..."
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 items-end">
                      <div>
                        <label className="block text-xs font-medium mb-1">Assignment / Practice Prompt</label>
                        <Input
                          value={lesson.assignmentPrompt}
                          onChange={(e) =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) => (i === lIdx ? { ...item, assignmentPrompt: e.target.value } : item))
                            )
                          }
                          placeholder="Optional student reflection prompt..."
                        />
                      </div>
                      <div>
                        <label className="inline-flex items-center gap-2 px-3 h-10 rounded-lg border border-input bg-background text-xs cursor-pointer hover:bg-muted">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === `${lIdx}-resource`
                              ? 'Uploading Document...'
                              : `Attach Downloadable Resource (${lesson.resources.length} attached)`}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.txt,.md,image/*"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(file, lIdx, 'resource');
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                          <ListChecks className="w-4 h-4 text-primary" />
                          Lesson Quiz Questions ({lesson.quizQuestions.length})
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setLessonsDraft((prev) =>
                              prev.map((item, i) =>
                                i === lIdx
                                  ? {
                                      ...item,
                                      quizQuestions: [
                                        ...item.quizQuestions,
                                        {
                                          question_text: '',
                                          question_type: 'multiple_choice',
                                          explanation: '',
                                          options: [
                                            { text: 'Option A', is_correct: true },
                                            { text: 'Option B', is_correct: false },
                                          ],
                                        },
                                      ],
                                    }
                                  : item
                              )
                            )
                          }
                        >
                          + Question
                        </Button>
                      </div>

                      {lesson.quizQuestions.map((q, qIdx) => (
                        <div key={qIdx} className="p-3 rounded-lg bg-background border border-border space-y-2">
                          <div className="flex gap-2">
                            <Input
                              value={q.question_text}
                              onChange={(e) =>
                                setLessonsDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === lIdx
                                      ? {
                                          ...item,
                                          quizQuestions: item.quizQuestions.map((qq, qi) =>
                                            qi === qIdx ? { ...qq, question_text: e.target.value } : qq
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                              placeholder={`Question ${qIdx + 1} prompt`}
                            />
                            <select
                              value={q.question_type}
                              onChange={(e) => {
                                const nextType = e.target.value as any;
                                setLessonsDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === lIdx
                                      ? {
                                          ...item,
                                          quizQuestions: item.quizQuestions.map((qq, qi) => {
                                            if (qi !== qIdx) return qq;
                                            const opts =
                                              nextType === 'true_false'
                                                ? [
                                                    { text: 'True', is_correct: true },
                                                    { text: 'False', is_correct: false },
                                                  ]
                                                : qq.options;
                                            return { ...qq, question_type: nextType, options: opts };
                                          }),
                                        }
                                      : item
                                  )
                                );
                              }}
                              className="h-10 rounded-lg border border-input bg-background px-2 text-xs"
                              aria-label="Question type"
                            >
                              <option value="multiple_choice">Multiple Choice</option>
                              <option value="multiple_select">Multiple Select</option>
                              <option value="true_false">True / False</option>
                            </select>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-2">
                            {q.options.map((opt, oIdx) => (
                              <div key={oIdx} className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={opt.is_correct}
                                  onChange={(e) =>
                                    setLessonsDraft((prev) =>
                                      prev.map((item, i) =>
                                        i === lIdx
                                          ? {
                                              ...item,
                                              quizQuestions: item.quizQuestions.map((qq, qi) =>
                                                qi === qIdx
                                                  ? {
                                                      ...qq,
                                                      options: qq.options.map((oo, oi) =>
                                                        oi === oIdx ? { ...oo, is_correct: e.target.checked } : oo
                                                      ),
                                                    }
                                                  : qq
                                              ),
                                            }
                                          : item
                                      )
                                    )
                                  }
                                  aria-label={`Mark option ${oIdx + 1} correct`}
                                />
                                <Input
                                  value={opt.text}
                                  onChange={(e) =>
                                    setLessonsDraft((prev) =>
                                      prev.map((item, i) =>
                                        i === lIdx
                                          ? {
                                              ...item,
                                              quizQuestions: item.quizQuestions.map((qq, qi) =>
                                                qi === qIdx
                                                  ? {
                                                      ...qq,
                                                      options: qq.options.map((oo, oi) =>
                                                        oi === oIdx ? { ...oo, text: e.target.value } : oo
                                                      ),
                                                    }
                                                  : qq
                                              ),
                                            }
                                          : item
                                      )
                                    )
                                  }
                                  className="h-8 text-xs"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingCourse} className="gap-2">
                  {savingCourse ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editingCourseId ? 'Save Course Updates' : 'Create & Save Course'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete "{deleteTarget?.title}"? Existing enrollments for this course will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteCourse} className="bg-destructive text-destructive-foreground">
              Delete Course
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
