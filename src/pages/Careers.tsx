import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Award,
  Target,
  CheckCircle2,
  BookOpen,
  Sparkles,
  ExternalLink,
  Loader2,
  Save,
  Download,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi, userApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const CAREER_TRACKS = [
  {
    id: 'Web Development',
    title: 'Accessible Web Developer',
    description: 'Build WCAG-compliant websites, semantic interfaces, and inclusive React applications.',
    skills: ['Semantic HTML', 'ARIA Landmarks', 'React Accessibility', 'Keyboard Navigation'],
  },
  {
    id: 'Design & UX',
    title: 'Inclusive UX & Accessibility Designer',
    description: 'Design high-contrast, cognitive-friendly, screen-reader-ready product experiences.',
    skills: ['Color Contrast', 'Screen Reader Flows', 'Accessible Prototyping', 'Universal Design'],
  },
  {
    id: 'Programming',
    title: 'Python & Software Engineering',
    description: 'Master Python programming, problem solving, and building assistive software tools.',
    skills: ['Python Core', 'Automation Scripts', 'Data Structures', 'Testing'],
  },
  {
    id: 'STEM',
    title: 'Data Literacy & Accessible STEM',
    description: 'Analyze datasets with alt-text charts, tabular summaries, and scientific Python.',
    skills: ['Data Visualization', 'Alt-Text Charts', 'Analytics', 'Statistics'],
  },
  {
    id: 'Assistive Tech',
    title: 'Assistive Technology Specialist',
    description: 'Audit digital products with NVDA, VoiceOver, captioning standards, and sign language UX.',
    skills: ['NVDA / JAWS Auditing', 'WCAG 2.2 AA', 'Captions & Sign Tracks', 'Accommodations'],
  },
];

const CURATED_RESOURCES = [
  {
    title: 'W3C Web Accessibility Initiative (WAI) Tutorials',
    description: 'Official guides for semantic markup, forms, carousels, and assistive technologies.',
    url: 'https://www.w3.org/WAI/tutorials/',
  },
  {
    title: 'MDN Accessibility Learning Area',
    description: 'Practical reference covering ARIA, HTML semantics, and multimedia accessibility.',
    url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility',
  },
  {
    title: 'A11y Project Checklist',
    description: 'Community-maintained WCAG audit checklist for modern web applications.',
    url: 'https://www.a11yproject.com/checklist/',
  },
];

export default function CareersPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [insights, setInsights] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [featuredCourses, setFeaturedCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const featRes = await coursesApi.getFeatured();
      if (featRes.success) setFeaturedCourses(featRes.data || []);

      if (user) {
        const [insRes, profRes] = await Promise.all([
          userApi.getDashboardInsights(),
          userApi.getProfile(),
        ]);
        if (insRes.success && insRes.data) {
          setInsights(insRes.data);
          setSelectedInterests(insRes.data.careerInterests || []);
          setSkillLevel(insRes.data.skillLevel || 'beginner');
        }
        if (profRes.success && profRes.data) {
          setCertificates(profRes.data.certificates || []);
        }
      }
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const toggleInterest = (category: string) => {
    setSelectedInterests((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  const handleSaveInterests = async () => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to save your career interests.' });
      return;
    }
    setSaving(true);
    try {
      const res = await userApi.updateProfile({ careerInterests: selectedInterests, skillLevel });
      if (res.success) {
        toast({
          title: 'Career Preferences Saved',
          description: 'Your personalized dashboard recommendations have been updated.',
        });
        await loadData();
        await refreshProfile();
      }
    } catch (err: any) {
      toast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCertificate = (cert: any) => {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${cert.title}</title>
<style>body{font-family:Georgia,serif;background:#f8fafc;padding:40px;text-align:center;color:#0f172a}.card{max-width:760px;margin:0 auto;background:#fff;border:6px double #0ea5e9;padding:48px;border-radius:16px}h1{color:#0284c7}.name{font-size:30px;font-weight:bold;margin:18px 0}.course{font-size:20px;color:#334155}</style></head>
<body><div class="card"><p>BEYONDEXTRA INCLUSIVE LEARNING PLATFORM</p><h1>Certificate of Completion</h1><p>Awarded to</p><div class="name">${cert.recipientName}</div><p>for completing</p><div class="course">${cert.courseTitle}</div><p>Issued ${cert.issueDate} • Instructor: ${cert.instructorName} • ID: ${cert.id}</p></div></body></html>`;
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

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const recommended =
    insights?.recommendations && insights.recommendations.length > 0
      ? insights.recommendations
      : featuredCourses;
  const skillProgress = insights?.skillProgress || [];

  return (
    <Layout>
      <section className="py-14 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl text-center">
          <span className="badge-primary mb-3 inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            Career &amp; Skill Development
          </span>
          <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4">
            Build In-Demand <span className="text-gradient">Accessible Tech Skills</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select your career goals, follow structured learning paths, track skill mastery, and earn verified course certificates.
          </p>
        </div>
      </section>

      <div className="section-padding container mx-auto px-4 sm:px-6 lg:px-8 space-y-12 max-w-6xl">
        <section className="card-elevated space-y-5" aria-labelledby="career-interests-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 id="career-interests-heading" className="text-2xl font-bold flex items-center gap-2">
                <Target className="w-6 h-6 text-primary" aria-hidden="true" />
                Your Career Interests &amp; Skill Level
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Selections save to your MongoDB profile and personalize recommendations on your Dashboard.
              </p>
            </div>
            {user ? (
              <Button onClick={handleSaveInterests} disabled={saving} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Preferences
              </Button>
            ) : (
              <Button asChild>
                <Link to="/login">Sign In to Personalize</Link>
              </Button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CAREER_TRACKS.map((track) => {
              const selected = selectedInterests.includes(track.id);
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => toggleInterest(track.id)}
                  aria-pressed={selected}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-border bg-background hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="font-semibold text-sm">{track.title}</h3>
                    {selected && <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" aria-hidden="true" />}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{track.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {track.skills.map((sk) => (
                      <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {sk}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="text-sm font-medium">Current Skill Level:</span>
            {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <Button
                key={lvl}
                type="button"
                size="sm"
                variant={skillLevel === lvl ? 'default' : 'outline'}
                onClick={() => setSkillLevel(lvl)}
                className="capitalize"
              >
                {lvl}
              </Button>
            ))}
          </div>
        </section>

        {user && (
          <section className="space-y-4" aria-labelledby="skill-progress-heading">
            <h2 id="skill-progress-heading" className="text-2xl font-bold flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-primary" aria-hidden="true" />
              Skill Mastery Progress
            </h2>
            {skillProgress.length === 0 ? (
              <div className="card-elevated text-sm text-muted-foreground">
                Enroll in courses and complete lessons to track your mastery across skill domains.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {skillProgress.map((sp: any) => (
                  <div key={sp.category} className="card-elevated space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{sp.category}</h3>
                      <span className="text-sm font-bold text-primary">{sp.masteryPercent}%</span>
                    </div>
                    <Progress value={sp.masteryPercent} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      {sp.completedLessons} / {sp.totalLessons} lessons completed ({sp.enrolled} course
                      {sp.enrolled === 1 ? '' : 's'})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="space-y-4" aria-labelledby="career-recommended-heading">
          <div className="flex items-center justify-between">
            <h2 id="career-recommended-heading" className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" aria-hidden="true" />
              Recommended Learning Path Courses
            </h2>
            <Link to="/courses" className="text-sm text-primary hover:underline flex items-center gap-1">
              Explore Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommended.slice(0, 6).map((course: any) => (
              <article key={course._id} className="card-elevated flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="badge-primary text-xs">{course.category}</span>
                    <span className="text-xs capitalize text-muted-foreground">{course.level}</span>
                  </div>
                  <h3 className="font-bold text-lg mb-1">{course.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{course.description}</p>
                  {course.reason && (
                    <p className="text-xs text-primary bg-primary/10 px-2.5 py-1 rounded-lg">{course.reason}</p>
                  )}
                </div>
                <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
                  <Link to={`/courses/${course._id}`}>
                    <BookOpen className="w-4 h-4" />
                    View Learning Path
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </section>

        {user && (
          <section className="space-y-4" aria-labelledby="certificates-heading">
            <h2 id="certificates-heading" className="text-2xl font-bold flex items-center gap-2">
              <Award className="w-6 h-6 text-warning" aria-hidden="true" />
              Earned Certificates ({certificates.length})
            </h2>
            {certificates.length === 0 ? (
              <div className="card-elevated text-sm text-muted-foreground">
                Complete 100% of any course to unlock a downloadable BeyonDextra Certificate of Completion.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {certificates.map((cert) => (
                  <div key={cert.id} className="card-elevated flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{cert.courseTitle}</p>
                      <p className="text-xs text-muted-foreground">
                        Issued {cert.issueDate} • ID: {cert.id}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleDownloadCertificate(cert)} className="gap-1.5">
                      <Download className="w-4 h-4" /> Download
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="space-y-4" aria-labelledby="career-resources-heading">
          <h2 id="career-resources-heading" className="text-2xl font-bold">
            Accessibility &amp; Career Skill Resources
          </h2>
          <p className="text-sm text-muted-foreground">
            Open, verifiable industry guides to prepare your accessible digital portfolio.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            {CURATED_RESOURCES.map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card-elevated hover:border-primary/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-semibold text-base mb-1">{res.title}</h3>
                  <p className="text-xs text-muted-foreground">{res.description}</p>
                </div>
                <span className="text-xs text-primary font-medium inline-flex items-center gap-1">
                  Visit Official Resource <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
