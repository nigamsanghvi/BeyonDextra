import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Search, Youtube, Sparkles, Clock, HandMetal, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { coursesApi, platformApi } from '@/services/api';

export function CoursesSection() {
  const { settings } = useAccessibility();
  const navigate = useNavigate();
  const [featuredCourses, setFeaturedCourses] = useState<any[]>([]);
  const [topicSuggestions, setTopicSuggestions] = useState<string[]>([]);

  useEffect(() => {
    coursesApi
      .getAll({ sort: 'popular', limit: 3 })
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setFeaturedCourses(res.data);
        }
      })
      .catch(() => {});

    platformApi
      .getYoutubeSuggestions()
      .then((res) => {
        if (res.success && Array.isArray(res.data?.topicSuggestions)) {
          setTopicSuggestions(res.data.topicSuggestions);
        }
      })
      .catch(() => {});
  }, []);

  const goToCoursesWithQuery = (query: string) => {
    navigate(`/courses?q=${encodeURIComponent(query)}`);
  };

  return (
    <section className="section-padding" aria-labelledby="courses-heading">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: settings.reduceMotion ? 0 : 0.5 }}
            className="badge-secondary mb-4"
          >
            <Youtube className="w-4 h-4 inline-block mr-1" aria-hidden="true" />
            Featured Tracks & Live YouTube Courses
          </motion.span>
          <motion.h2
            id="courses-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: settings.reduceMotion ? 0 : 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold"
          >
            Explore <span className="text-gradient-warm">Inclusive Courses</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: settings.reduceMotion ? 0 : 0.5, delay: 0.2 }}
            className="text-muted-foreground mt-4 max-w-2xl mx-auto text-lg"
          >
            Learn with Sign Language PiP, full transcripts, live YouTube playlists, and interactive quizzes.
          </motion.p>
        </div>

        {/* Live Featured Courses from MongoDB */}
        {featuredCourses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {featuredCourses.map((c) => (
              <div
                key={c._id}
                className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all flex flex-col group"
              >
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={c.thumbnail}
                    alt={c.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-semibold px-2.5 py-1 rounded-full">
                    {c.category}
                  </span>
                  <span className="absolute top-3 right-3 bg-black/80 text-white text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                    <HandMetal className="w-3 h-3 text-secondary" /> ASL PiP
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <Clock className="w-3.5 h-3.5" /> {c.duration} • <span className="capitalize">{c.level}</span> • ⭐ {c.rating}
                    </div>
                    <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors">{c.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{c.description}</p>
                  </div>
                  <Button asChild size="sm" className="w-full">
                    <Link to={`/courses/${c._id}`}>
                      <Play className="w-4 h-4 mr-1" /> Start Course
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Topic Suggestions Grid */}
        {topicSuggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: settings.reduceMotion ? 0 : 0.5, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-3 mb-10"
          >
            {topicSuggestions.map((topic, index) => (
              <motion.button
                key={topic}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{
                  duration: settings.reduceMotion ? 0 : 0.3,
                  delay: settings.reduceMotion ? 0 : 0.3 + index * 0.05,
                }}
                whileHover={{ scale: settings.reduceMotion ? 1 : 1.05 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => goToCoursesWithQuery(topic)}
                className="px-5 py-2.5 rounded-full border border-border bg-card hover:bg-primary/10 hover:border-primary/40 transition-colors text-sm font-medium cursor-pointer flex items-center gap-2 group"
              >
                {topic}
                <ArrowRight
                  className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                  aria-hidden="true"
                />
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: settings.reduceMotion ? 0 : 0.5, delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Button size="lg" onClick={() => navigate('/courses')} className="group">
            <Search className="w-4 h-4 mr-2" aria-hidden="true" />
            Browse All Courses
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
          </Button>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
            Live YouTube playlists & quizzes included
          </span>
        </motion.div>
      </div>
    </section>
  );
}
