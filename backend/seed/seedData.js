import { starterCatalog } from './starterCatalog.js';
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

    // 2. Create 6 Rich Courses with Notes, Resources & Quizzes
    const courses = starterCatalog(instructor);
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
