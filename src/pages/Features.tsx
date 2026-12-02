import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { platformApi } from '@/services/api';
import {
  Eye,
  Ear,
  Brain,
  Hand,
  Video,
  FileText,
  BookOpen,
  MessageSquare,
  Award,
  Shield,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

const iconMap: Record<string, any> = {
  Eye,
  Ear,
  Brain,
  Hand,
  Video,
  FileText,
  BookOpen,
  MessageSquare,
  Award,
  Shield,
};

export default function FeaturesPage() {
  const [content, setContent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    platformApi
      .getSiteContent('features')
      .then((res) => {
        if (res.success && res.data) {
          setContent(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const accessibilityFeatures = content?.data?.accessibilityFeatures || [];
  const platformFeatures = content?.data?.platformFeatures || [];

  return (
    <Layout>
      <section className="section-padding bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="badge-secondary mb-6">{content?.badge || 'Features'}</span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold mb-6">
                Built for <span className="text-gradient-warm">Accessibility</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                {content?.subtitle ||
                  'Every feature is designed with inclusivity at its core. Explore our comprehensive accessibility tools and platform capabilities.'}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="section-padding" aria-labelledby="accessibility-heading">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 id="accessibility-heading" className="text-3xl sm:text-4xl font-display font-bold mb-6">
              Comprehensive Accessibility
            </h2>
            <p className="text-lg text-muted-foreground">
              WCAG 2.2 AAA compliant with features for every type of learner.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {accessibilityFeatures.map((category: any, index: number) => {
              const IconComp = iconMap[category.icon] || Eye;
              return (
                <motion.div
                  key={category.category}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="card-elevated"
                >
                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-primary/10">
                      <IconComp className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="font-semibold text-xl">{category.category}</h3>
                  </div>
                  <ul className="space-y-3">
                    {(category.features || []).map((feature: string) => (
                      <li key={feature} className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-padding bg-muted/30" aria-labelledby="platform-heading">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 id="platform-heading" className="text-3xl sm:text-4xl font-display font-bold mb-6">
              Platform Capabilities
            </h2>
            <p className="text-lg text-muted-foreground">Powerful learning tools designed for everyone.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {platformFeatures.map((feature: any, index: number) => {
              const IconComp = iconMap[feature.icon] || Video;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="card-elevated"
                >
                  <div className="p-3 rounded-xl bg-primary/10 w-fit mb-4">
                    <IconComp className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-display font-bold mb-6">Experience Accessible Learning</h2>
            <p className="text-lg text-muted-foreground mb-8">
              All core inclusive courses, quizzes, and accessibility tools are free for learners.
            </p>
            <Button size="lg" asChild className="btn-hero">
              <Link to="/register">
                Get Started Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
