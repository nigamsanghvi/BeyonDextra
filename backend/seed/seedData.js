import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import User from '../models/User.js';
import Course from '../models/Course.js';
import CommunityThread from '../models/CommunityThread.js';
import Enrollment from '../models/Enrollment.js';
import Event from '../models/Event.js';
import SupportTicket from '../models/SupportTicket.js';
import PlatformSettings from '../models/PlatformSettings.js';
import ChatConversation from '../models/ChatConversation.js';
import Language from '../models/Language.js';
import Playlist from '../models/Playlist.js';
import Testimonial from '../models/Testimonial.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import SiteContent from '../models/SiteContent.js';
import { BadgeDefinition, RewardItem } from '../models/GamificationCatalog.js';
import {
  LANGUAGES_SEED,
  BADGE_DEFINITIONS_SEED,
  REWARD_ITEMS_SEED,
  TESTIMONIALS_SEED,
  PLAYLISTS_SEED,
  KNOWLEDGE_ARTICLES_SEED,
  SITE_CONTENT_SEED,
} from './catalogSeedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beyondextra');
    console.log('Connected to MongoDB for seeding...');

    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      CommunityThread.deleteMany({}),
      Enrollment.deleteMany({}),
      Event.deleteMany({}),
      SupportTicket.deleteMany({}),
      PlatformSettings.deleteMany({}),
      ChatConversation.deleteMany({}),
      Language.deleteMany({}),
      Playlist.deleteMany({}),
      Testimonial.deleteMany({}),
      KnowledgeArticle.deleteMany({}),
      SiteContent.deleteMany({}),
      BadgeDefinition.deleteMany({}),
      RewardItem.deleteMany({}),
    ]);
    console.log('Cleared existing database records.');

    // 0. Seed Catalog & Site Content Collections
    await Promise.all([
      Language.insertMany(LANGUAGES_SEED),
      Playlist.insertMany(PLAYLISTS_SEED),
      Testimonial.insertMany(TESTIMONIALS_SEED),
      KnowledgeArticle.insertMany(KNOWLEDGE_ARTICLES_SEED),
      SiteContent.insertMany(SITE_CONTENT_SEED),
      BadgeDefinition.insertMany(BADGE_DEFINITIONS_SEED),
      RewardItem.insertMany(REWARD_ITEMS_SEED),
    ]);
    console.log('Seeded languages, playlists, testimonials, knowledge base, badges, rewards, and site content.');

    // 1. Create Users (deterministic IDs for core demo accounts so reseeds don't break active demo tokens)
    const learner = await User.create({
      _id: new mongoose.Types.ObjectId('65f000000000000000000001'),
      name: 'Diya Shah',
      email: 'learner@beyondextra.com',
      password: 'password123',
      role: 'learner',
      avatar: '👩‍🎓',
      bio: 'Enthusiastic learner exploring accessible web development, Python, and inclusive digital design.',
      phone: '+91 98765 43210',
      location: 'Ahmedabad, India',
      xp: 2450,
      level: 10,
      streak: 7,
      twoFactorEnabled: true,
      notificationsEnabled: true,
      badges: [
        { id: 'b1', name: 'First Steps', description: 'Complete your first lesson', icon: 'Star' },
        { id: 'b2', name: 'Quick Learner', description: 'Complete 2+ lessons in a day or earn 500+ XP', icon: 'Zap' },
        { id: 'b3', name: 'Streak Master', description: 'Maintain a 7-day learning streak', icon: 'Flame' },
        { id: 'b4', name: 'Course Champion', description: 'Complete a full course', icon: 'Trophy' },
      ],
      accessibilitySettings: {
        highContrast: false,
        colorBlindMode: false,
        dyslexiaFont: false,
        largeText: false,
        increasedSpacing: false,
        reduceMotion: false,
        screenReaderOptimized: true,
        textToSpeech: true,
        speechToText: true,
        focusHighlight: true,
      },
    });

    const instructor = await User.create({
      _id: new mongoose.Types.ObjectId('65f000000000000000000002'),
      name: 'Dr. Sarah Mitchell',
      email: 'instructor@beyondextra.com',
      password: 'password123',
      role: 'instructor',
      avatar: '👩‍🏫',
      bio: 'Accessibility Specialist and Full-Stack Engineering Instructor with 10+ years experience.',
      location: 'Boston, MA',
      xp: 4850,
      level: 20,
      streak: 14,
      badges: [
        { id: 'b1', name: 'First Steps', description: 'Complete your first lesson', icon: 'Star' },
        { id: 'b5', name: 'Community Helper', description: 'Post or reply in the community forum', icon: 'Award' },
      ],
    });

    const admin = await User.create({
      _id: new mongoose.Types.ObjectId('65f000000000000000000003'),
      name: 'Admin User',
      email: 'admin@beyondextra.com',
      password: 'password123',
      role: 'admin',
      avatar: '🛡️',
      bio: 'BeyonDextra Platform Administrator',
      location: 'San Francisco, CA',
      xp: 6200,
      level: 25,
      streak: 21,
      twoFactorEnabled: true,
    });

    const peer1 = await User.create({
      name: 'Marcus Thompson',
      email: 'marcus@beyondextra.com',
      password: 'password123',
      role: 'learner',
      avatar: '👨‍🦯',
      bio: 'Screen reader power user and Python automation enthusiast.',
      location: 'Chicago, IL',
      xp: 3120,
      level: 13,
      streak: 9,
    });

    const peer2 = await User.create({
      name: 'Emily Rodriguez',
      email: 'emily@beyondextra.com',
      password: 'password123',
      role: 'learner',
      avatar: '👩‍💻',
      bio: 'Advocating for dyslexia-friendly typography and inclusive UX.',
      location: 'Austin, TX',
      xp: 2890,
      level: 12,
      streak: 5,
    });

    const peer3 = await User.create({
      name: 'Aisha Patel',
      email: 'aisha@beyondextra.com',
      password: 'password123',
      role: 'learner',
      avatar: '👩‍🎨',
      bio: 'UI/UX designer focusing on Deaf-accessible visual communication.',
      location: 'London, UK',
      xp: 1940,
      level: 8,
      streak: 4,
    });

    console.log('Created 6 demo & community users.');

    // 2. Create 6 Rich Courses with Transcripts, Resources, Sign Language & Quizzes
    const courses = [
      {
        title: 'Accessible Web Development Fundamentals',
        description: 'Master WCAG 2.2 guidelines, ARIA landmarks, keyboard navigation, and semantic HTML for truly inclusive web applications.',
        instructor: instructor._id,
        instructorName: instructor.name,
        thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60',
        duration: '4 weeks',
        duration_hours: 6,
        level: 'beginner',
        category: 'Web Development',
        rating: 4.9,
        enrolledCount: 1420,
        accessibilityFeatures: ['Sign Language Videos', 'Audio Descriptions', 'Full Transcripts', 'Screen Reader Optimized', 'Keyboard Focus'],
        modules: [
          {
            title: 'Module 1: Introduction to Web Accessibility',
            order: 1,
            lessons: [
              {
                title: 'Understanding Digital Barriers & Universal Design',
                type: 'video',
                duration: '8 min',
                duration_minutes: 8,
                content_url: 'https://www.youtube.com/watch?v=mU6anWqZJcc',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Welcome to Accessible Web Development! In this introductory lesson, we explore why digital accessibility is a fundamental human right. Over 1 billion individuals globally live with some form of disability. Universal design ensures that our digital experiences accommodate everyone seamlessly—from screen reader users and keyboard-only navigators to learners who rely on captions and sign language.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 1,
                resources: [
                  {
                    title: 'Universal Design & WCAG 2.2 Quick Reference',
                    type: 'checklist',
                    description: 'Printable checklist covering Perceivable, Operable, Understandable, and Robust (POUR) principles.',
                    content: 'POUR Principles Summary:\n1. Perceivable: Text alternatives (alt), captions, adaptable layouts.\n2. Operable: Full keyboard support, no keyboard traps, sufficient time.\n3. Understandable: Readable copy, predictable navigation, input error guidance.\n4. Robust: Clean semantic HTML and valid ARIA roles.',
                  },
                ],
                quiz: {
                  title: 'Universal Design Knowledge Check',
                  description: 'Verify your grasp of core digital accessibility principles.',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'What do the four letters in WCAG POUR stand for?',
                      options: [
                        { text: 'Perceivable, Operable, Understandable, Robust', is_correct: true },
                        { text: 'Private, Open, Unified, Responsive', is_correct: false },
                        { text: 'Portable, Optional, Usable, Rapid', is_correct: false },
                      ],
                      explanation: 'WCAG 2.2 is organized around four foundational principles: Perceivable, Operable, Understandable, and Robust.',
                      points: 1,
                    },
                    {
                      question_text: 'Why should accessibility be built from the start rather than added later?',
                      options: [
                        { text: 'It creates cleaner architecture and prevents exclusion for all users', is_correct: true },
                        { text: 'It eliminates the need for CSS', is_correct: false },
                        { text: 'It is only useful for mobile phones', is_correct: false },
                      ],
                      explanation: 'Universal design benefits everyone and avoids costly retrofits.',
                      points: 1,
                    },
                  ],
                },
              },
              {
                title: 'Semantic HTML & Keyboard Navigation',
                type: 'video',
                duration: '12 min',
                duration_minutes: 12,
                content_url: 'https://www.youtube.com/watch?v=3elGSZSWTbM',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'In this lesson, we break down semantic markup: header, nav, main, section, and footer elements. We demonstrate how screen readers parse document landmarks and how to maintain logical keyboard tab sequences using native button and anchor tags.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 2,
                resources: [
                  {
                    title: 'Semantic HTML5 Landmark Cheatsheet',
                    type: 'guide',
                    description: 'Mapping of HTML5 structural elements to ARIA landmark roles.',
                    content: '<header> -> banner\n<nav> -> navigation\n<main> -> main\n<aside> -> complementary\n<footer> -> contentinfo\nAlways use <button> for actions and <a> for navigation.',
                  },
                ],
                quiz: {
                  title: 'Semantic HTML & Keyboard Quiz',
                  description: 'Check your understanding of HTML landmarks and keyboard navigation.',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'Which HTML tag should be used for a clickable action that submits or toggles state?',
                      options: [
                        { text: '<button>', is_correct: true },
                        { text: '<div onclick="...">', is_correct: false },
                        { text: '<span>', is_correct: false },
                      ],
                      explanation: 'Native <button> elements work automatically with Tab, Enter, Space, and screen readers.',
                      points: 1,
                    },
                    {
                      question_text: 'Which landmark wraps the primary unique content of a page?',
                      options: [
                        { text: '<main>', is_correct: true },
                        { text: '<div>', is_correct: false },
                        { text: '<marquee>', is_correct: false },
                      ],
                      explanation: 'Screen readers provide a shortcut to jump directly to the <main> landmark.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
          {
            title: 'Module 2: ARIA & Dynamic Interfaces',
            order: 2,
            lessons: [
              {
                title: 'ARIA Roles, States, and Properties',
                type: 'video',
                duration: '15 min',
                duration_minutes: 15,
                content_url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'ARIA (Accessible Rich Internet Applications) bridges gaps when native HTML semantics fall short. We cover aria-live regions, aria-expanded, and accessible modal focus management.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: false,
                order: 1,
                resources: [
                  {
                    title: 'ARIA Live Regions & Focus Patterns',
                    type: 'code',
                    description: 'Example snippets for accessible alerts, accordions, and dialogs.',
                    content: '<div role="status" aria-live="polite">Saved successfully</div>\n<button aria-expanded="false" aria-controls="menu-list">Menu</button>',
                  },
                ],
                quiz: {
                  title: 'ARIA Mastery Check',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'What does aria-live="polite" do?',
                      options: [
                        { text: 'Announces dynamic updates when the screen reader finishes its current speech', is_correct: true },
                        { text: 'Hides an element from everyone', is_correct: false },
                        { text: 'Changes background contrast automatically', is_correct: false },
                      ],
                      explanation: 'aria-live="polite" announces changes cleanly without cutting off ongoing speech.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        title: 'Inclusive UX Design Principles',
        description: 'Learn how to design empathetic, cognitive-friendly, and colorblind-safe interfaces using modern UX heuristics and high-contrast systems.',
        instructor: instructor._id,
        instructorName: instructor.name,
        thumbnail: 'https://images.unsplash.com/photo-1581291518655-9523c93269c3?w=800&auto=format&fit=crop&q=60',
        duration: '3 weeks',
        duration_hours: 4,
        level: 'intermediate',
        category: 'UX Design',
        rating: 4.8,
        enrolledCount: 980,
        accessibilityFeatures: ['Dyslexia Friendly Layouts', 'High Contrast Mode', 'Sign Language Overlay', 'Cognitive Breakdowns'],
        modules: [
          {
            title: 'Module 1: Color, Contrast, and Typography',
            order: 1,
            lessons: [
              {
                title: 'Color Blindness and Contrast Ratios',
                type: 'video',
                duration: '10 min',
                duration_minutes: 10,
                content_url: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Explore deuteranopia, protanopia, and tritanopia. We discuss WCAG AA (4.5:1) and AAA (7:1) contrast compliance and typography choices like OpenDyslexic for dyslexic learners.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 1,
                resources: [
                  {
                    title: 'WCAG Contrast & Colorblind-Safe Palette Guide',
                    type: 'guide',
                    description: 'Minimum contrast ratios and pairing icons/labels with color.',
                    content: 'Normal text AA: 4.5:1 | Large text AA: 3:1 | Normal text AAA: 7:1.\nNever rely on color alone to convey errors or status—always pair with icons or text.',
                  },
                ],
                quiz: {
                  title: 'Color & Contrast Check',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'What is the minimum WCAG AA contrast ratio for normal body text?',
                      options: [
                        { text: '4.5:1', is_correct: true },
                        { text: '1.5:1', is_correct: false },
                        { text: '2.0:1', is_correct: false },
                      ],
                      explanation: 'WCAG AA requires at least 4.5:1 contrast for normal text and 3:1 for large text.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        title: 'Python Programming for Inclusive Tech',
        description: 'Build clean, readable Python applications from scratch with screen-reader-friendly workflows, automation scripts, and structured exercises.',
        instructor: instructor._id,
        instructorName: 'James Chen',
        thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=60',
        duration: '5 weeks',
        duration_hours: 8,
        level: 'beginner',
        category: 'Python & Programming',
        rating: 4.9,
        enrolledCount: 1650,
        accessibilityFeatures: ['Full Transcripts', 'Code Audio Guides', 'Sign Language Videos', 'Interactive Quizzes'],
        modules: [
          {
            title: 'Module 1: Python Foundations',
            order: 1,
            lessons: [
              {
                title: 'Variables, Types, and Readable Syntax',
                type: 'video',
                duration: '14 min',
                duration_minutes: 14,
                content_url: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Python emphasizes readability. In this lesson we define variables, strings, numbers, and lists while exploring how indentation makes code structure predictable for screen readers and Braille displays.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 1,
                resources: [
                  {
                    title: 'Python Starter Workbook',
                    type: 'code',
                    description: 'Practice snippets for variables, lists, and loops.',
                    content: 'name = "Learner"\nscores = [95, 88, 100]\nprint(f"Average: {sum(scores)/len(scores)}")',
                  },
                ],
                quiz: {
                  title: 'Python Syntax Quiz',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'How does Python group statements inside a function or loop?',
                      options: [
                        { text: 'Indentation (whitespace)', is_correct: true },
                        { text: 'Square brackets', is_correct: false },
                        { text: 'HTML tags', is_correct: false },
                      ],
                      explanation: 'Python uses indentation to define code blocks cleanly.',
                      points: 1,
                    },
                  ],
                },
              },
              {
                title: 'Functions, Loops & Accessible CLI Tools',
                type: 'video',
                duration: '16 min',
                duration_minutes: 16,
                content_url: 'https://www.youtube.com/watch?v=_uQrJ0TkZlc',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Learn how to write reusable Python functions with clear docstrings and build keyboard-friendly command line tools with clear prompts.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 2,
                resources: [
                  {
                    title: 'Accessible CLI Patterns in Python',
                    type: 'guide',
                    description: 'Design tips for screen-reader-friendly terminal output.',
                    content: 'Avoid ASCII art spinners; provide clear text status lines and explicit prompts.',
                  },
                ],
                quiz: {
                  title: 'Functions & Loops Quiz',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'Which keyword defines a reusable function in Python?',
                      options: [
                        { text: 'def', is_correct: true },
                        { text: 'func', is_correct: false },
                        { text: 'create', is_correct: false },
                      ],
                      explanation: 'The "def" keyword defines a Python function.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        title: 'Data Science & Accessible Visualization',
        description: 'Analyze datasets with Python and build charts with colorblind-safe palettes, sonification concepts, and screen-reader data tables.',
        instructor: instructor._id,
        instructorName: instructor.name,
        thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
        duration: '4 weeks',
        duration_hours: 5,
        level: 'intermediate',
        category: 'Data Science',
        rating: 4.7,
        enrolledCount: 840,
        accessibilityFeatures: ['Colorblind Safe Charts', 'Full Transcripts', 'Tabular Data Alternatives'],
        modules: [
          {
            title: 'Module 1: Inclusive Data Storytelling',
            order: 1,
            lessons: [
              {
                title: 'Accessible Charts, Alt Text & Data Tables',
                type: 'video',
                duration: '11 min',
                duration_minutes: 11,
                content_url: 'https://www.youtube.com/watch?v=ua-CiDNNj30',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Every chart tells a story—but visual charts alone exclude blind and colorblind readers. Learn how to pair visualizations with concise summary alt text, patterns/textures, and clean HTML data tables.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 1,
                resources: [
                  {
                    title: 'Accessible Chart Checklist',
                    type: 'checklist',
                    description: 'Essential checks for colorblind-safe and screen-reader-friendly charts.',
                    content: '1. Use Viridis or Okabe-Ito colorblind-safe palettes.\n2. Add direct data labels.\n3. Provide an accompanying summary & accessible table.',
                  },
                ],
                quiz: {
                  title: 'Accessible Data Viz Quiz',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'What should accompany complex visual charts for screen reader users?',
                      options: [
                        { text: 'A clear text summary and accessible underlying data table', is_correct: true },
                        { text: 'Only a decorative CSS animation', is_correct: false },
                        { text: 'Removing axis labels', is_correct: false },
                      ],
                      explanation: 'Providing a takeaway summary plus structured tabular data ensures full comprehension.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        title: 'Assistive Technology & Screen Reader Mastery',
        description: 'Hands-on mastery of NVDA, VoiceOver, keyboard-first workflows, Braille displays, and voice-driven productivity tools.',
        instructor: instructor._id,
        instructorName: 'Sarah Williams',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
        duration: '2 weeks',
        duration_hours: 3,
        level: 'beginner',
        category: 'Accessibility',
        rating: 5.0,
        enrolledCount: 1120,
        accessibilityFeatures: ['Audio Descriptions', 'Keyboard Shortcuts', 'Sign Language Videos', 'Screen Reader Ready'],
        modules: [
          {
            title: 'Module 1: Navigating the Modern Web',
            order: 1,
            lessons: [
              {
                title: 'NVDA & VoiceOver Essential Shortcuts',
                type: 'video',
                duration: '9 min',
                duration_minutes: 9,
                content_url: 'https://www.youtube.com/watch?v=3elGSZSWTbM',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'Master rapid navigation using headings (H), landmarks (D), links (K), and form fields (F) in NVDA and VoiceOver rotor controls.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: true,
                order: 1,
                resources: [
                  {
                    title: 'NVDA & VoiceOver Shortcut Card',
                    type: 'guide',
                    description: 'Quick reference for web navigation keys.',
                    content: 'NVDA: H = Next Heading | D = Next Landmark | F = Form Field | Insert+F7 = Elements List.',
                  },
                ],
                quiz: {
                  title: 'Assistive Navigation Quiz',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'Which key commonly jumps to the next heading in browse mode on NVDA/JAWS?',
                      options: [
                        { text: 'H', is_correct: true },
                        { text: 'Q', is_correct: false },
                        { text: 'Z', is_correct: false },
                      ],
                      explanation: 'Pressing H cycles through page headings when using NVDA or JAWS in browse mode.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        title: 'Accessible React & Modern Frontend Architecture',
        description: 'Build production React apps with accessible dialogs, focus trapping, custom hooks, and automated accessibility testing.',
        instructor: instructor._id,
        instructorName: instructor.name,
        thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
        duration: '4 weeks',
        duration_hours: 7,
        level: 'advanced',
        category: 'Web Development',
        rating: 4.9,
        enrolledCount: 730,
        accessibilityFeatures: ['Sign Language Videos', 'Code Examples', 'Full Transcripts', 'Interactive Quizzes'],
        modules: [
          {
            title: 'Module 1: Accessible Component Patterns',
            order: 1,
            lessons: [
              {
                title: 'Focus Management & Accessible Modals in React',
                type: 'video',
                duration: '15 min',
                duration_minutes: 15,
                content_url: 'https://www.youtube.com/watch?v=bMknfKXIFA8',
                sign_language_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                transcript: 'When a modal dialog opens in React, keyboard focus must move inside it, Escape must close it, and focus must return to the trigger button upon closing.',
                hasTranscript: true,
                hasSignLanguage: true,
                hasAudioDescription: false,
                order: 1,
                resources: [
                  {
                    title: 'React Modal Focus Hook Example',
                    type: 'code',
                    description: 'Reusable pattern for returning focus on modal close.',
                    content: 'Use Radix Dialog or track triggerRef.current.focus() in a cleanup effect.',
                  },
                ],
                quiz: {
                  title: 'React Accessibility Quiz',
                  passing_score: 70,
                  questions: [
                    {
                      question_text: 'Where should keyboard focus go immediately after closing an accessible modal dialog?',
                      options: [
                        { text: 'Back to the button or element that opened the modal', is_correct: true },
                        { text: 'Nowhere (blurred)', is_correct: false },
                        { text: 'To the browser address bar', is_correct: false },
                      ],
                      explanation: 'Returning focus to the trigger preserves the user’s place on the page.',
                      points: 1,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
    ];

    const createdCourses = await Course.insertMany(courses);
    console.log(`Created ${createdCourses.length} comprehensive accessible courses.`);

    // 3. Create Sample Enrollments (1 in-progress, 1 completed for certificate)
    const course0 = createdCourses[0];
    const course4 = createdCourses[4];

    await Enrollment.create({
      user: learner._id,
      course: course0._id,
      progress: 33,
      completedLessons: [course0.modules[0].lessons[0]._id.toString()],
      watchTimeSeconds: {
        [course0.modules[0].lessons[0]._id.toString()]: 480,
      },
      quizAttempts: [
        {
          lessonId: course0.modules[0].lessons[0]._id.toString(),
          score: 2,
          maxScore: 2,
          passed: true,
          completedAt: new Date(Date.now() - 86400000),
        },
      ],
    });

    await Enrollment.create({
      user: learner._id,
      course: course4._id,
      progress: 100,
      completedLessons: [course4.modules[0].lessons[0]._id.toString()],
      watchTimeSeconds: {
        [course4.modules[0].lessons[0]._id.toString()]: 540,
      },
      quizAttempts: [
        {
          lessonId: course4.modules[0].lessons[0]._id.toString(),
          score: 1,
          maxScore: 1,
          passed: true,
          completedAt: new Date(Date.now() - 172800000),
        },
      ],
      completedAt: new Date(Date.now() - 172800000),
    });

    await Enrollment.create({
      user: peer1._id,
      course: createdCourses[2]._id,
      progress: 50,
      completedLessons: [createdCourses[2].modules[0].lessons[0]._id.toString()],
      watchTimeSeconds: {
        [createdCourses[2].modules[0].lessons[0]._id.toString()]: 720,
      },
    });

    // 4. Create Community Threads
    await CommunityThread.insertMany([
      {
        title: 'Tips for using screen readers with code editors?',
        content: 'I am transitioning to full-time web development using NVDA and VS Code. Does anyone have keyboard shortcut sheets or plugin recommendations that speed up debugging?',
        author: learner._id,
        authorName: learner.name,
        authorAvatar: learner.avatar,
        category: 'Accessibility',
        isPinned: true,
        isSolved: true,
        views: 156,
        likes: [instructor._id, peer1._id, peer2._id],
        replies: [
          {
            author: instructor._id,
            authorName: instructor.name,
            authorAvatar: instructor.avatar,
            content: 'Great question, Diya! Enable VS Code Screen Reader Mode (Alt+F1) and turn on audio cues for breakpoint hits and syntax errors.',
            createdAt: new Date(Date.now() - 7200000),
          },
          {
            author: peer1._id,
            authorName: peer1.name,
            authorAvatar: peer1.avatar,
            content: 'Also try Ctrl+Shift+O to jump directly between symbols/functions—it saves so much time!',
            createdAt: new Date(Date.now() - 3600000),
          },
        ],
      },
      {
        title: 'Study Group: Accessible React Components with ARIA',
        content: 'Looking for 3-4 peers to practice building accessible modals, tabs, and carousels from scratch following WCAG 2.2 AA guidelines.',
        author: instructor._id,
        authorName: instructor.name,
        authorAvatar: instructor.avatar,
        category: 'Study Groups',
        isPinned: false,
        isSolved: false,
        views: 89,
        likes: [learner._id, peer3._id],
        replies: [
          {
            author: peer2._id,
            authorName: peer2.name,
            authorAvatar: peer2.avatar,
            content: 'Count me in! I would love to pair on accessible form validation.',
            createdAt: new Date(Date.now() - 5400000),
          },
        ],
      },
      {
        title: 'How to implement accessible form error announcements in React?',
        content: 'What is the cleanest way to connect error messages to inputs using aria-describedby and aria-invalid?',
        author: peer2._id,
        authorName: peer2.name,
        authorAvatar: peer2.avatar,
        category: 'Technical Help',
        isPinned: false,
        isSolved: true,
        views: 124,
        likes: [learner._id],
        replies: [
          {
            author: instructor._id,
            authorName: instructor.name,
            authorAvatar: instructor.avatar,
            content: 'Set aria-invalid={Boolean(error)} on the <input>, give the error <p> a stable id, and reference it via aria-describedby.',
            createdAt: new Date(Date.now() - 18000000),
          },
        ],
      },
      {
        title: 'Transitioning into an Accessibility Engineer career',
        content: 'For anyone preparing for CPACC or WAS certifications, what portfolio projects stood out most to hiring teams?',
        author: peer3._id,
        authorName: peer3.name,
        authorAvatar: peer3.avatar,
        category: 'Career Advice',
        isPinned: false,
        isSolved: false,
        views: 74,
        likes: [peer1._id],
        replies: [],
      },
    ]);

    // 5. Create Upcoming Events
    await Event.insertMany([
      {
        title: 'Live Q&A: WCAG 2.2 & Accessible Web Apps',
        description: 'Interactive office hours covering keyboard traps, focus visible, and ARIA live regions with live sign language interpretation.',
        dateLabel: 'Tomorrow, 3:00 PM',
        scheduledAt: new Date(Date.now() + 86400000),
        instructor: 'Dr. Sarah Mitchell',
        category: 'Live Q&A',
        accessibilitySupport: ['Live Captions', 'ASL Interpreter', 'Transcripts'],
        attendees: [learner._id],
      },
      {
        title: 'Workshop: Debugging Python with Screen Readers',
        description: 'Practical walkthrough on navigating tracebacks, virtual environments, and pytest with NVDA.',
        dateLabel: 'Friday, 2:00 PM',
        scheduledAt: new Date(Date.now() + 3 * 86400000),
        instructor: 'James Chen',
        category: 'Workshop',
        accessibilitySupport: ['Screen Reader Walkthrough', 'Code Captions'],
        attendees: [],
      },
      {
        title: 'Inclusive Design Critique & Portfolio Review',
        description: 'Get constructive feedback on color contrast, typography, and cognitive clarity from UX mentors.',
        dateLabel: 'Next Tuesday, 5:00 PM',
        scheduledAt: new Date(Date.now() + 5 * 86400000),
        instructor: 'Aisha Patel',
        category: 'Design Crit',
        accessibilitySupport: ['Sign Language Interpreter', 'High-Contrast Slides'],
        attendees: [],
      },
    ]);

    // 6. Initial Support / Accommodation Tickets & Platform Settings
    await SupportTicket.insertMany([
      {
        name: 'Marcus Thompson',
        email: 'marcus@beyondextra.com',
        type: 'accommodation',
        subject: 'Braille-formatted Python Workbook Request',
        message: 'Could we also download a plain-text BRF-ready version of Module 1 notes?',
        accommodationDetails: 'Refreshable Braille Display (40-cell)',
        status: 'open',
        user: peer1._id,
      },
      {
        name: 'Emily Rodriguez',
        email: 'emily@beyondextra.com',
        type: 'contact',
        subject: 'Great experience with OpenDyslexic toggle',
        message: 'Just wanted to thank the team—the increased line spacing helped me finish Module 1 smoothly!',
        status: 'resolved',
        user: peer2._id,
      },
    ]);

    await PlatformSettings.create({
      key: 'global',
      requireAdmin2FA: true,
      sessionTimeoutMinutes: 30,
      emailNotifications: true,
      weeklyReports: true,
      allowPublicRegistration: true,
    });

    await ChatConversation.create({
      user: learner._id,
      title: 'WCAG & Screen Reader Tips',
      messages: [
        {
          role: 'user',
          content: 'What are the best practices for screen reader accessibility?',
          createdAt: new Date(Date.now() - 3600000),
        },
        {
          role: 'assistant',
          content: 'Start with native semantic HTML (<main>, <nav>, <button>, <label>), maintain a logical heading hierarchy, and use aria-live="polite" for dynamic status updates.',
          createdAt: new Date(Date.now() - 3590000),
        },
      ],
    });

    console.log('Seeded events, tickets, settings, and AI chat history.');
    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDB();
