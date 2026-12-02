import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  Calendar,
  Edit,
  BookOpen,
  Trophy,
  Clock,
  Star,
  Shield,
  Bell,
  Palette,
  Loader2,
  Save,
  X,
  Download,
  Eye,
  Award,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { AccessibilityPanel } from '@/components/accessibility/AccessibilityPanel';
import { useAuth } from '@/contexts/AuthContext';
import { userApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const avatarOptions = ['👩‍🎓', '👨‍🎓', '👩‍💻', '👨‍💻', '👩‍🎨', '👨‍🦯', '👩‍🏫', '🛡️'];

export default function Profile() {
  const { user, isLoading: authLoading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Editable form state
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [avatar, setAvatar] = useState('');

  // Certificate preview modal
  const [activeCertificate, setActiveCertificate] = useState<any | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const fetchProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await userApi.getProfile();
      if (res.success && res.data) {
        setProfileData(res.data);
        setName(res.data.name || '');
        setBio(res.data.bio || '');
        setPhone(res.data.phone || '');
        setLocation(res.data.location || '');
        setAvatar(res.data.avatar || '');
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user?.id]);

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await userApi.updateProfile({ name, bio, phone, location, avatar });
      if (res.success) {
        toast({ title: 'Profile Updated', description: 'Your changes have been saved to your account.' });
        setIsEditing(false);
        await fetchProfile();
        await refreshProfile();
      }
    } catch (err: any) {
      toast({ title: 'Update Failed', description: err.message || 'Could not save profile', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSetting = async (field: 'twoFactorEnabled' | 'notificationsEnabled') => {
    if (!profileData) return;
    const nextVal = !profileData[field];
    try {
      const res = await userApi.updateProfile({ [field]: nextVal });
      if (res.success) {
        setProfileData((prev: any) => ({ ...prev, [field]: nextVal }));
        toast({
          title: 'Preference Updated',
          description: `${field === 'twoFactorEnabled' ? 'Two-Factor Auth' : 'Notifications'} ${nextVal ? 'enabled' : 'disabled'}.`,
        });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDownloadCertificate = (cert: any) => {
    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>${cert.title}</title>
<style>
body{font-family:Georgia,serif;background:#f8fafc;padding:40px;text-align:center;color:#0f172a}
.card{max-width:760px;margin:0 auto;background:#fff;border:6px double #0ea5e9;padding:48px;border-radius:16px}
h1{color:#0284c7;margin-bottom:8px}
.name{font-size:32px;font-weight:bold;margin:20px 0}
.course{font-size:22px;color:#334155;margin:12px 0}
.meta{margin-top:32px;font-size:14px;color:#64748b}
</style></head>
<body><div class="card">
<p>BEYONDEXTRA INCLUSIVE LEARNING PLATFORM</p>
<h1>Certificate of Completion</h1>
<p>This certifies that</p>
<div class="name">${cert.recipientName}</div>
<p>has successfully completed the accessible course</p>
<div class="course">${cert.courseTitle}</div>
<div class="meta">Issued on ${cert.issueDate} • Instructor: ${cert.instructorName} • Credential ID: ${cert.id}</div>
</div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cert.id}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user || !profileData) return null;

  const enrolledCourses = profileData.enrollments || [];
  const certificates = profileData.certificates || [];
  const stats = profileData.stats || {
    activeCourses: 0,
    coursesCompleted: 0,
    hoursLearned: 0,
    badgesEarned: 0,
    streak: 1,
  };

  const initials = (profileData.name || 'U')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const joinDate = profileData.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Member';

  return (
    <Layout>
      <div className="min-h-screen bg-muted/30 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Profile Sidebar */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <div className="bg-card rounded-xl p-6 border border-border">
                {/* Avatar */}
                <div className="relative w-28 h-28 mx-auto mb-4">
                  <div className="w-full h-full rounded-full bg-primary/10 flex items-center justify-center text-4xl font-bold text-primary">
                    {avatar || initials}
                  </div>
                </div>

                {isEditing && (
                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground text-center mb-2">Choose Avatar</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {avatarOptions.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setAvatar(emoji)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border ${
                            avatar === emoji ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Name & Email */}
                <div className="text-center mb-6">
                  {isEditing ? (
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="text-center font-bold mb-2"
                      aria-label="Full Name"
                    />
                  ) : (
                    <h1 className="text-xl font-bold">{profileData.name}</h1>
                  )}
                  <p className="text-muted-foreground text-sm">{profileData.email}</p>
                  <span className="badge-primary mt-2 text-xs capitalize inline-block">{profileData.role}</span>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <BookOpen className="w-5 h-5 mx-auto text-primary mb-1" />
                    <p className="text-xl font-bold">{stats.activeCourses}</p>
                    <p className="text-xs text-muted-foreground">Courses</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <Clock className="w-5 h-5 mx-auto text-primary mb-1" />
                    <p className="text-xl font-bold">{stats.hoursLearned}</p>
                    <p className="text-xs text-muted-foreground">Hours</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <Trophy className="w-5 h-5 mx-auto text-warning mb-1" />
                    <p className="text-xl font-bold">{stats.badgesEarned}</p>
                    <p className="text-xs text-muted-foreground">Badges</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <Star className="w-5 h-5 mx-auto text-accent mb-1" />
                    <p className="text-xl font-bold">{stats.streak}</p>
                    <p className="text-xs text-muted-foreground">Day Streak</p>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    {isEditing ? (
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" />
                    ) : (
                      <span>{profileData.phone || 'Not provided'}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    {isEditing ? (
                      <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country" />
                    ) : (
                      <span>{profileData.location || 'Not provided'}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    <span>Joined {joinDate}</span>
                  </div>
                </div>

                {isEditing ? (
                  <div className="flex gap-2 mt-6">
                    <Button className="flex-1" onClick={() => handleSaveProfile()} disabled={saving}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                      Save
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditing(false)} disabled={saving}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button className="w-full mt-6" variant="outline" onClick={() => setIsEditing(true)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                )}
              </div>
            </motion.div>

            {/* Main Content */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-2"
            >
              <Tabs defaultValue="overview" className="space-y-6">
                <TabsList className="bg-card border border-border p-1 flex-wrap h-auto">
                  <TabsTrigger value="overview" className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="courses" className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    Courses ({enrolledCourses.length})
                  </TabsTrigger>
                  <TabsTrigger value="certificates" className="flex items-center gap-2">
                    <Trophy className="w-4 h-4" />
                    Certificates ({certificates.length})
                  </TabsTrigger>
                  <TabsTrigger value="accessibility" className="flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Accessibility
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                  {/* Bio */}
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">About Me</h3>
                      {!isEditing && (
                        <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
                          <Edit className="w-4 h-4 mr-1" /> Edit
                        </Button>
                      )}
                    </div>
                    {isEditing ? (
                      <div className="space-y-3">
                        <Textarea
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="Tell the community about your learning goals..."
                          rows={4}
                        />
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                            Cancel
                          </Button>
                          <Button size="sm" onClick={() => handleSaveProfile()} disabled={saving}>
                            Save Changes
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">{profileData.bio || 'No bio added yet.'}</p>
                    )}
                  </div>

                  {/* Recent Activity */}
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <h3 className="font-semibold mb-4">Recent Learning Activity</h3>
                    {enrolledCourses.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No course activity yet. Start a course to track progress!</p>
                    ) : (
                      <div className="space-y-4">
                        {enrolledCourses.slice(0, 3).map((course: any) => (
                          <div key={course._id} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <BookOpen className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-sm">{course.title}</p>
                              <p className="text-xs text-muted-foreground">
                                Updated {new Date(course.lastAccessed).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{course.progress}%</p>
                              <Progress value={course.progress} className="w-20 h-1 mt-1" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Account Settings */}
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <h3 className="font-semibold mb-4">Account Preferences</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Shield className="w-5 h-5 text-primary" />
                          <div>
                            <p className="font-medium text-sm">Two-Factor Auth</p>
                            <p className="text-xs text-muted-foreground">
                              {profileData.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleSetting('twoFactorEnabled')}
                        >
                          {profileData.twoFactorEnabled ? 'Disable' : 'Enable'}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Bell className="w-5 h-5 text-primary" />
                          <div>
                            <p className="font-medium text-sm">Notifications</p>
                            <p className="text-xs text-muted-foreground">
                              {profileData.notificationsEnabled ? 'Email & In-App' : 'Muted'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleSetting('notificationsEnabled')}
                        >
                          {profileData.notificationsEnabled ? 'Mute' : 'Enable'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="courses" className="space-y-6">
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <h3 className="font-semibold mb-4">Enrolled Courses</h3>
                    {enrolledCourses.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground mb-4">You haven't enrolled in any courses yet.</p>
                        <Button asChild>
                          <Link to="/courses">Explore Courses</Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {enrolledCourses.map((course: any) => (
                          <div key={course._id} className="p-4 bg-muted/50 rounded-lg">
                            <div className="flex items-start justify-between gap-4 mb-3">
                              <div>
                                <p className="font-medium">{course.title}</p>
                                <p className="text-sm text-muted-foreground">
                                  {course.completedLessonsCount} of {course.totalLessonsCount} lessons completed
                                </p>
                              </div>
                              <Button size="sm" asChild>
                                <Link
                                  to={
                                    course.nextLessonId
                                      ? `/courses/${course.courseId}/lessons/${course.nextLessonId}`
                                      : `/courses/${course.courseId}`
                                  }
                                >
                                  {course.progress === 100 ? 'Review' : 'Continue'}
                                </Link>
                              </Button>
                            </div>
                            <div className="flex items-center gap-3">
                              <Progress value={course.progress} className="flex-1" />
                              <span className="text-sm font-medium">{course.progress}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="certificates" className="space-y-6">
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <h3 className="font-semibold mb-4">My Verified Certificates</h3>
                    {certificates.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Award className="w-12 h-12 mx-auto mb-3 opacity-40" />
                        <p>Complete 100% of any course to earn a verifiable certificate!</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {certificates.map((cert: any) => (
                          <div
                            key={cert.id}
                            className="p-6 bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl border border-primary/20"
                          >
                            <div className="flex items-start justify-between mb-4">
                              <Trophy className="w-8 h-8 text-primary" />
                              <span className="px-2 py-1 bg-success/20 text-success text-xs rounded-full">
                                Verified
                              </span>
                            </div>
                            <h4 className="font-semibold">{cert.courseTitle}</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              Issued {cert.issueDate} • ID: {cert.id}
                            </p>
                            <div className="flex gap-2 mt-4">
                              <Button size="sm" variant="outline" onClick={() => setActiveCertificate(cert)}>
                                <Eye className="w-3.5 h-3.5 mr-1" />
                                View
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => handleDownloadCertificate(cert)}>
                                <Download className="w-3.5 h-3.5 mr-1" />
                                Download
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="accessibility" className="space-y-6">
                  <div className="bg-card rounded-xl p-6 border border-border">
                    <AccessibilityPanel />
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Certificate Modal */}
      <AnimatePresence>
        {activeCertificate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border-4 border-primary/40 rounded-2xl max-w-xl w-full p-8 text-center relative shadow-2xl"
            >
              <button
                onClick={() => setActiveCertificate(null)}
                className="absolute right-4 top-4 p-2 rounded-lg hover:bg-muted"
                aria-label="Close certificate preview"
              >
                <X className="w-5 h-5" />
              </button>
              <Trophy className="w-12 h-12 text-primary mx-auto mb-3" />
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                BeyonDextra Inclusive Learning Platform
              </p>
              <h2 className="text-2xl font-display font-bold mb-4">Certificate of Completion</h2>
              <p className="text-sm text-muted-foreground">This certifies that</p>
              <p className="text-2xl font-bold text-gradient my-2">{activeCertificate.recipientName}</p>
              <p className="text-sm text-muted-foreground">has successfully completed</p>
              <p className="text-lg font-semibold mt-1 mb-4">{activeCertificate.courseTitle}</p>
              <p className="text-xs text-muted-foreground mb-6">
                Issued {activeCertificate.issueDate} • Instructor: {activeCertificate.instructorName} • Credential ID:{' '}
                {activeCertificate.id}
              </p>
              <Button onClick={() => handleDownloadCertificate(activeCertificate)}>
                <Download className="w-4 h-4 mr-2" />
                Download Certificate
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
