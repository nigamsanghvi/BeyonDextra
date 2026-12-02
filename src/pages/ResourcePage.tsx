import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2, Send, Loader2, Shield, Sparkles, ArrowRight } from 'lucide-react';
import { platformApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ResourcePageProps {
  pageKey:
    | 'pricing'
    | 'careers'
    | 'blog'
    | 'contact'
    | 'accessibility'
    | 'wcag'
    | 'assistive-tech'
    | 'accommodations'
    | 'privacy'
    | 'terms'
    | 'cookies';
}

export default function ResourcePage({ pageKey }: ResourcePageProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [accommodationDetails, setAccommodationDetails] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setLoading(true);
    setSubmitted(false);
    platformApi
      .getSiteContent(`page:${pageKey}`)
      .then((res) => {
        if (res.success && res.data) {
          setInfo(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [pageKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formType = info?.data?.showForm;
      const res = await platformApi.submitContact({
        name,
        email,
        type: formType === 'accommodation' ? 'accommodation' : 'contact',
        subject,
        message,
        accommodationDetails,
      });
      if (res.success) {
        setSubmitted(true);
        toast({ title: 'Request Submitted', description: res.message });
        setSubject('');
        setMessage('');
        setAccommodationDetails('');
      }
    } catch (err: any) {
      toast({ title: 'Submission Failed', description: err.message || 'Please check your inputs', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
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

  const sections = info?.data?.sections || [];
  const showForm = info?.data?.showForm;

  return (
    <Layout>
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center">
          <span className="badge-primary mb-4 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {info?.badge || 'Information'}
          </span>
          <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4">{info?.title || 'BeyonDextra'}</h1>
          <p className="text-lg text-muted-foreground">{info?.subtitle}</p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl space-y-8">
          {sections.map((sec: any) => (
            <div key={sec.heading} className="card-elevated">
              <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                {sec.heading}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{sec.body}</p>
              {sec.bullets && (
                <ul className="space-y-2">
                  {sec.bullets.map((b: string) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {showForm && (
            <div className="card-elevated">
              {submitted ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
                  <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
                  <p className="text-muted-foreground mb-6">
                    Your {showForm === 'accommodation' ? 'accommodation request' : 'message'} has been saved in MongoDB.
                  </p>
                  <Button onClick={() => setSubmitted(false)} variant="outline">
                    Send Another Request
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Full Name</label>
                      <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Email Address</label>
                      <Input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Subject</label>
                    <Input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={
                        showForm === 'accommodation'
                          ? 'e.g., Requesting Braille or extended quiz time'
                          : 'How can we help?'
                      }
                    />
                  </div>
                  {showForm === 'accommodation' && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Assistive Tech / Format Needed</label>
                      <Input
                        value={accommodationDetails}
                        onChange={(e) => setAccommodationDetails(e.target.value)}
                        placeholder="e.g., NVDA, ASL Interpreter, Refreshable Braille Display"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium mb-1">Details</label>
                    <Textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share details so we can support you promptly..."
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                    Submit Request
                  </Button>
                </form>
              )}
            </div>
          )}

          <div className="text-center pt-4">
            <Button asChild variant="outline">
              <Link to="/courses">
                Explore Inclusive Courses <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
