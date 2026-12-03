import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  BookOpen,
  BarChart3,
  Settings,
  Shield,
  Bell,
  Eye,
  Edit,
  Trash2,
  Plus,
  Search,
  Download,
  UserCheck,
  UserX,
  GraduationCap,
  MessageSquare,
  AlertTriangle,
  Loader2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi, coursesApi, communityApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

export default function Admin() {
  const [activeTab, setActiveTab] = useState('overview');
  const { user, role, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [reportedThreads, setReportedThreads] = useState<any[]>([]);
  const [platformSettings, setPlatformSettings] = useState<any>(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [courseSearch, setCourseSearch] = useState('');

  // Modals
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState('learner');
  const [uStatus, setUStatus] = useState('active');

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cCategory, setCCategory] = useState('Web Development');
  const [cLevel, setCLevel] = useState('beginner');
  const [cDuration, setCDuration] = useState('3 weeks');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [interpreterUrl, setInterpreterUrl] = useState('');
  const [lessonTranscript, setLessonTranscript] = useState('');
  const [cLessonTitle, setCLessonTitle] = useState('Introduction & Accessibility Overview');

  useEffect(() => {
    if (!isLoading && (!user || role !== 'admin')) {
      navigate('/dashboard');
    }
  }, [user, role, isLoading, navigate]);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [ovRes, usersRes, coursesRes, ticketsRes, settingsRes, repRes] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getUsers({ search: userSearch || undefined, role: userRoleFilter }),
        coursesApi.getAll({ search: courseSearch || undefined, includeDrafts: true, limit: 50 }),
        adminApi.getTickets(),
        adminApi.getSettings(),
        communityApi.getReportedThreads().catch(() => ({ success: false, data: [] })),
      ]);
      if (ovRes.success) setOverview(ovRes.data);
      if (usersRes.success) setUsers(usersRes.data || []);
      if (coursesRes.success) setCourses(coursesRes.data || []);
      if (ticketsRes.success) setTickets(ticketsRes.data || []);
      if (settingsRes.success) setPlatformSettings(settingsRes.data);
      if (repRes.success) setReportedThreads(repRes.data || []);
    } catch (err: any) {
      toast({ title: 'Error loading admin data', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && role === 'admin') {
      loadAllAdminData();
    }
  }, [user?.id, role]);

  useEffect(() => {
    if (user && role === 'admin') {
      adminApi.getUsers({ search: userSearch || undefined, role: userRoleFilter }).then((r) => {
        if (r.success) setUsers(r.data || []);
      });
    }
  }, [userSearch, userRoleFilter]);

  useEffect(() => {
    if (user && role === 'admin') {
      coursesApi.getAll({ search: courseSearch || undefined, limit: 50 }).then((r) => {
        if (r.success) setCourses(r.data || []);
      });
    }
  }, [courseSearch]);

  const handleExportReport = () => {
    const rows = [
      ['Type', 'Name/Title', 'Category/Role', 'Metric'],
      ...users.map((u) => ['User', u.name, u.role, `${u.xp || 0} XP`]),
      ...courses.map((c) => ['Course', c.title, c.category, `${c.enrolledCount || 0} students`]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beyondextra-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Report Exported', description: 'CSV analytics report downloaded.' });
  };

  const openAddUserModal = () => {
    setEditingUser(null);
    setUName('');
    setUEmail('');
    setUPassword('password123');
    setURole('learner');
    setUStatus('active');
    setUserModalOpen(true);
  };

  const openEditUserModal = (u: any) => {
    setEditingUser(u);
    setUName(u.name);
    setUEmail(u.email);
    setUPassword('');
    setURole(u.role);
    setUStatus(u.status || 'active');
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const res = await adminApi.updateUser(editingUser._id, {
          name: uName,
          role: uRole,
          status: uStatus,
        });
        if (res.success) {
          toast({ title: 'User Updated' });
          setUserModalOpen(false);
          loadAllAdminData();
        }
      } else {
        const res = await adminApi.createUser({
          name: uName,
          email: uEmail,
          password: uPassword,
          role: uRole,
          status: uStatus,
        });
        if (res.success) {
          toast({ title: 'User Created' });
          setUserModalOpen(false);
          loadAllAdminData();
        }
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      const res = await adminApi.deleteUser(id);
      if (res.success) {
        toast({ title: 'User Deleted' });
        loadAllAdminData();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await coursesApi.create({
        title: cTitle,
        description: cDesc,
        category: cCategory,
        level: cLevel,
        duration: cDuration,
        modules: [
          {
            title: 'Module 1: Getting Started',
            order: 1,
            lessons: [
              {
                title: cLessonTitle,
                type: lessonVideoUrl.trim() ? 'video' : 'text',
                duration: '10 min',
                duration_minutes: 10,
                content_url: lessonVideoUrl.trim(),
                sign_language_url: lessonVideoUrl.trim() ? interpreterUrl.trim() : '',
                transcript: lessonVideoUrl.trim() ? lessonTranscript.trim() : '',
                lesson_notes: lessonVideoUrl.trim() ? '' : lessonTranscript.trim(),
                hasTranscript: Boolean(lessonVideoUrl.trim() && lessonTranscript.trim()),
                hasSignLanguage: Boolean(lessonVideoUrl.trim() && interpreterUrl.trim()),
                order: 1,
              },
            ],
          },
        ],
      });
      if (res.success) {
        toast({ title: 'Course Created!' });
        setCourseModalOpen(false);
        setCTitle('');
        setCDesc('');
        loadAllAdminData();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteCourse = async (id: string) => {
    try {
      const res = await coursesApi.delete(id);
      if (res.success) {
        toast({ title: 'Course Deleted' });
        loadAllAdminData();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleToggleTicketStatus = async (ticket: any) => {
    const nextStatus = ticket.status === 'resolved' ? 'open' : 'resolved';
    try {
      const res = await adminApi.updateTicketStatus(ticket._id, nextStatus);
      if (res.success) {
        setTickets((prev) => prev.map((t) => (t._id === ticket._id ? res.data : t)));
        toast({ title: `Ticket marked ${nextStatus}` });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleUpdateSetting = async (patch: Record<string, any>) => {
    try {
      const res = await adminApi.updateSettings(patch);
      if (res.success) {
        setPlatformSettings(res.data);
        toast({ title: 'Platform Settings Saved' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleModerate = async (threadId: string, action: 'hide' | 'unhide' | 'dismiss_reports') => {
    try {
      const res = await communityApi.moderateThread(threadId, action);
      if (res.success) {
        toast({ title: 'Moderation Applied', description: res.message });
        const repRes = await communityApi.getReportedThreads();
        if (repRes.success) setReportedThreads(repRes.data || []);
      }
    } catch (err: any) {
      toast({ title: 'Moderation Failed', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteModeratedThread = async (threadId: string) => {
    try {
      const res = await communityApi.deleteThread(threadId);
      if (res.success) {
        setReportedThreads((prev) => prev.filter((t) => t._id !== threadId));
        toast({ title: 'Thread Deleted' });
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

  if (!user || role !== 'admin') return null;

  const stats = overview?.stats || {
    totalUsers: users.length,
    activeCourses: courses.length,
    completionRate: 0,
    supportTickets: tickets.length,
  };

  const statsCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users },
    { label: 'Active Courses', value: stats.activeCourses, icon: BookOpen },
    { label: 'Avg Completion', value: `${stats.completionRate}%`, icon: GraduationCap },
    { label: 'Open Tickets', value: stats.supportTickets, icon: MessageSquare },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground mt-1">Manage users, courses, support tickets, and platform settings</p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={handleExportReport}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              <Button onClick={() => setCourseModalOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Course
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statsCards.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="bg-card rounded-xl p-6 border border-border"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <stat.icon className="w-6 h-6 text-primary" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-card border border-border p-1 flex-wrap h-auto">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Users ({users.length})
              </TabsTrigger>
              <TabsTrigger value="courses" className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Courses ({courses.length})
              </TabsTrigger>
              <TabsTrigger value="tickets" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Tickets ({tickets.length})
              </TabsTrigger>
              <TabsTrigger value="moderation" className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Moderation ({reportedThreads.length})
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Settings
              </TabsTrigger>
            </TabsList>

            {/* OVERVIEW */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-card rounded-xl p-6 border border-border">
                  <h3 className="font-semibold mb-4">7-Day Platform Activity</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview?.activitySeries || []}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="day" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="activeUsers" name="Active Users" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="engagements" name="Engagements" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-card rounded-xl p-6 border border-border">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">System Alerts</h3>
                    <Bell className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="space-y-3">
                    {(overview?.alerts || []).map((alert: any) => (
                      <div
                        key={alert.id}
                        className={`p-3 rounded-lg border ${
                          alert.type === 'warning'
                            ? 'bg-warning/10 border-warning/30'
                            : alert.type === 'success'
                            ? 'bg-success/10 border-success/30'
                            : 'bg-muted/50 border-border'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium">{alert.message}</p>
                            <p className="text-xs text-muted-foreground mt-1">{alert.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-card rounded-xl p-6 border border-border">
                  <h3 className="font-semibold mb-4">Course Completion by Category</h3>
                  <div className="space-y-4">
                    {(overview?.categoryCompletion || []).map((item: any) => (
                      <div key={item.category}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">{item.category}</span>
                          <span className="text-sm text-muted-foreground">{item.progress}%</span>
                        </div>
                        <Progress value={item.progress} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-card rounded-xl p-6 border border-border">
                  <h3 className="font-semibold mb-4">Top Performing Courses</h3>
                  <div className="space-y-3">
                    {(overview?.topCourses || []).map((course: any, idx: number) => (
                      <div key={course._id} className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-medium flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{course.title}</p>
                          <p className="text-xs text-muted-foreground">{course.students} students</p>
                        </div>
                        <span className="text-sm font-medium">⭐ {course.rating}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* USERS */}
            <TabsContent value="users" className="space-y-6">
              <div className="bg-card rounded-xl border border-border">
                <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users by name or email..."
                      className="pl-9"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label="Filter users by role"
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-2 border border-input rounded-md bg-background text-sm"
                  >
                    <option value="all">All Roles</option>
                    <option value="learner">Learner</option>
                    <option value="instructor">Instructor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button onClick={openAddUserModal}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add User
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-4 font-medium text-muted-foreground">User</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Role</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">XP</th>
                        <th className="text-right p-4 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u._id} className="border-b border-border last:border-b-0 hover:bg-muted/50">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                                {u.avatar || u.name?.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium">{u.name}</p>
                                <p className="text-sm text-muted-foreground">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="px-2 py-1 rounded-full text-xs font-medium capitalize bg-primary/10 text-primary">
                              {u.role}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`flex items-center gap-1 text-sm capitalize ${
                                u.status === 'active'
                                  ? 'text-success'
                                  : u.status === 'pending'
                                  ? 'text-warning'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {u.status === 'active' ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                              {u.status || 'active'}
                            </span>
                          </td>
                          <td className="p-4 text-sm">{(u.xp || 0).toLocaleString()} XP</td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" aria-label="Edit user" onClick={() => openEditUserModal(u)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                aria-label="Delete user"
                                onClick={() => handleDeleteUser(u._id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            {/* COURSES */}
            <TabsContent value="courses" className="space-y-6">
              <div className="bg-card rounded-xl border border-border">
                <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search courses..."
                      className="pl-9"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                    />
                  </div>
                  <Button onClick={() => setCourseModalOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Course
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-4 font-medium text-muted-foreground">Course</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Instructor</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Students</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Level</th>
                        <th className="text-left p-4 font-medium text-muted-foreground">Rating</th>
                        <th className="text-right p-4 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((course) => (
                        <tr key={course._id} className="border-b border-border last:border-b-0 hover:bg-muted/50">
                          <td className="p-4">
                            <p className="font-medium">{course.title}</p>
                            <p className="text-xs text-muted-foreground">{course.category}</p>
                          </td>
                          <td className="p-4 text-muted-foreground">{course.instructorName}</td>
                          <td className="p-4">{course.enrolledCount || 0}</td>
                          <td className="p-4 capitalize">{course.level}</td>
                          <td className="p-4">⭐ {course.rating || 4.8}</td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" aria-label="View course" asChild>
                                <Link to={`/courses/${course._id}`}>
                                  <Eye className="w-4 h-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                aria-label="Delete course"
                                onClick={() => handleDeleteCourse(course._id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            {/* TICKETS */}
            <TabsContent value="tickets" className="space-y-6">
              <div className="bg-card rounded-xl p-6 border border-border">
                <h3 className="font-semibold mb-4">Contact & Accessibility Accommodation Requests</h3>
                {tickets.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No support tickets submitted yet.</p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((t) => (
                      <div key={t._id} className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs uppercase font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded">
                              {t.type}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                t.status === 'resolved' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                          <h4 className="font-semibold">{t.subject}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{t.message}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            From {t.name} ({t.email})
                            {t.accommodationDetails ? ` • Device/Need: ${t.accommodationDetails}` : ''}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant={t.status === 'resolved' ? 'outline' : 'default'}
                          onClick={() => handleToggleTicketStatus(t)}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          {t.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* MODERATION */}
            <TabsContent value="moderation" className="space-y-6">
              <div className="bg-card rounded-xl p-6 border border-border">
                <h3 className="font-semibold mb-4">Community Content Moderation Queue</h3>
                {reportedThreads.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No reported or hidden community threads right now.</p>
                ) : (
                  <div className="space-y-4">
                    {reportedThreads.map((t) => (
                      <div key={t._id} className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{t.title}</h4>
                            {t.isHidden && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-warning/20 text-warning">
                                Hidden
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-destructive font-medium">
                            {(t.reports || []).length} report(s)
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{t.content}</p>
                        {(t.reports || []).length > 0 && (
                          <div className="text-xs bg-background p-2.5 rounded-lg border border-border space-y-1">
                            {(t.reports || []).map((r: any, idx: number) => (
                              <p key={idx}>
                                <strong>{r.reporterName || 'User'}:</strong> {r.reason}
                              </p>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleModerate(t._id, t.isHidden ? 'unhide' : 'hide')}
                          >
                            {t.isHidden ? 'Unhide Post' : 'Hide Post'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleModerate(t._id, 'dismiss_reports')}
                          >
                            Dismiss Reports
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteModeratedThread(t._id)}
                          >
                            Delete Thread
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* SETTINGS */}
            <TabsContent value="settings" className="space-y-6">
              {platformSettings && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <div className="flex items-center gap-3 mb-4">
                      <Shield className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold">Security Settings</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Two-Factor Authentication</p>
                          <p className="text-sm text-muted-foreground">Require 2FA for all admin accounts</p>
                        </div>
                        <Button
                          variant={platformSettings.requireAdmin2FA ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleUpdateSetting({ requireAdmin2FA: !platformSettings.requireAdmin2FA })}
                        >
                          {platformSettings.requireAdmin2FA ? 'Enabled' : 'Disabled'}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Public Registration</p>
                          <p className="text-sm text-muted-foreground">Allow new learners to register freely</p>
                        </div>
                        <Button
                          variant={platformSettings.allowPublicRegistration ? 'default' : 'outline'}
                          size="sm"
                          onClick={() =>
                            handleUpdateSetting({ allowPublicRegistration: !platformSettings.allowPublicRegistration })
                          }
                        >
                          {platformSettings.allowPublicRegistration ? 'Allowed' : 'Restricted'}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-card rounded-xl p-6 border border-border">
                    <div className="flex items-center gap-3 mb-4">
                      <Bell className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold">Notification Settings</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Email Notifications</p>
                          <p className="text-sm text-muted-foreground">Receive alerts via email</p>
                        </div>
                        <Button
                          variant={platformSettings.emailNotifications ? 'default' : 'outline'}
                          size="sm"
                          onClick={() =>
                            handleUpdateSetting({ emailNotifications: !platformSettings.emailNotifications })
                          }
                        >
                          {platformSettings.emailNotifications ? 'Enabled' : 'Disabled'}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Weekly Reports</p>
                          <p className="text-sm text-muted-foreground">Automated analytics summary</p>
                        </div>
                        <Button
                          variant={platformSettings.weeklyReports ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleUpdateSetting({ weeklyReports: !platformSettings.weeklyReports })}
                        >
                          {platformSettings.weeklyReports ? 'Enabled' : 'Disabled'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Add/Edit User Modal */}
      <AnimatePresence>
        {userModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl max-w-md w-full p-6 relative"
            >
              <button
                onClick={() => setUserModalOpen(false)}
                className="absolute right-4 top-4 p-2 rounded-lg hover:bg-muted"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold mb-4">{editingUser ? 'Edit User' : 'Add New User'}</h2>
              <form onSubmit={handleSaveUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Full Name</label>
                  <Input required value={uName} onChange={(e) => setUName(e.target.value)} />
                </div>
                {!editingUser && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">Email</label>
                      <Input required type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Password</label>
                      <Input required type="password" value={uPassword} onChange={(e) => setUPassword(e.target.value)} />
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Role</label>
                    <select
                      value={uRole}
                      onChange={(e) => setURole(e.target.value)}
                      className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                    >
                      <option value="learner">Learner</option>
                      <option value="instructor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Status</label>
                    <select
                      value={uStatus}
                      onChange={(e) => setUStatus(e.target.value)}
                      className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="pending">Pending</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">{editingUser ? 'Save Changes' : 'Create User'}</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Course Modal */}
      <AnimatePresence>
        {courseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 relative max-h-[90dvh] overflow-y-auto"
            >
              <button
                onClick={() => setCourseModalOpen(false)}
                className="absolute right-4 top-4 p-2 rounded-lg hover:bg-muted"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold mb-4">Create New Inclusive Course</h2>
              <form onSubmit={handleCreateCourse} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Course Title</label>
                  <Input
                    required
                    placeholder="e.g., Accessible Mobile App Design"
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <Textarea
                    required
                    rows={3}
                    placeholder="Course goals and accessibility features..."
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Category</label>
                    <Input value={cCategory} onChange={(e) => setCCategory(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Level</label>
                    <select
                      value={cLevel}
                      onChange={(e) => setCLevel(e.target.value)}
                      className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Duration</label>
                    <Input value={cDuration} onChange={(e) => setCDuration(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">First Lesson Title</label>
                  <Input required value={cLessonTitle} onChange={(e) => setCLessonTitle(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="lesson-video-url">Lesson video URL</label>
                  <Input id="lesson-video-url" type="url" pattern="https?://.+" value={lessonVideoUrl} onChange={(e) => setLessonVideoUrl(e.target.value)} />
                </div>
                {lessonVideoUrl.trim() && (
                  <div>
                    <label className="block text-sm font-medium mb-1" htmlFor="interpreter-url">Sign language video URL</label>
                    <Input id="interpreter-url" type="url" pattern="https?://.+" value={interpreterUrl} onChange={(e) => setInterpreterUrl(e.target.value)} aria-describedby="interpreter-url-help" />
                    <p id="interpreter-url-help" className="mt-1 text-sm text-muted-foreground">Use a direct video file timed to the lesson from the beginning.</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="lesson-transcript">{lessonVideoUrl.trim() ? 'Lesson transcript' : 'Lesson notes'}</label>
                  <Textarea id="lesson-transcript" required={!lessonVideoUrl.trim()} rows={3} value={lessonTranscript} onChange={(e) => setLessonTranscript(e.target.value)} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setCourseModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Publish Course</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
