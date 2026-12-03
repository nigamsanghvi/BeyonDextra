export function starterCatalog(instructor = { name: "BeyonDextra" }) {
  return [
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
      accessibilityFeatures: ['Lesson Notes', 'Screen Reader Optimized', 'Keyboard Focus'],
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
              lesson_notes: 'Welcome to Accessible Web Development! In this introductory lesson, we explore why digital accessibility is a fundamental human right. Over 1 billion individuals globally live with some form of disability. Universal design ensures that our digital experiences accommodate everyone seamlessly—from screen reader users and keyboard-only navigators to learners who rely on captions and sign language.',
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
              lesson_notes: 'In this lesson, we break down semantic markup: header, nav, main, section, and footer elements. We demonstrate how screen readers parse document landmarks and how to maintain logical keyboard tab sequences using native button and anchor tags.',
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
              lesson_notes: 'ARIA (Accessible Rich Internet Applications) bridges gaps when native HTML semantics fall short. We cover aria-live regions, aria-expanded, and accessible modal focus management.',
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
      accessibilityFeatures: ['Dyslexia Friendly Layouts', 'High Contrast Mode', 'Cognitive Breakdowns'],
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
              lesson_notes: 'Explore deuteranopia, protanopia, and tritanopia. We discuss WCAG AA (4.5:1) and AAA (7:1) contrast compliance and typography choices like OpenDyslexic for dyslexic learners.',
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
      accessibilityFeatures: ['Lesson Notes', 'Interactive Quizzes'],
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
              lesson_notes: 'Python emphasizes readability. In this lesson we define variables, strings, numbers, and lists while exploring how indentation makes code structure predictable for screen readers and Braille displays.',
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
              lesson_notes: 'Learn how to write reusable Python functions with clear docstrings and build keyboard-friendly command line tools with clear prompts.',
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
      accessibilityFeatures: ['Colorblind Safe Charts', 'Lesson Notes', 'Tabular Data Alternatives'],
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
              lesson_notes: 'Every chart tells a story—but visual charts alone exclude blind and colorblind readers. Learn how to pair visualizations with concise summary alt text, patterns/textures, and clean HTML data tables.',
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
      accessibilityFeatures: ['Keyboard Shortcuts', 'Screen Reader Ready'],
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
              lesson_notes: 'Master rapid navigation using headings (H), landmarks (D), links (K), and form fields (F) in NVDA and VoiceOver rotor controls.',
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
      accessibilityFeatures: ['Code Examples', 'Lesson Notes', 'Interactive Quizzes'],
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
              lesson_notes: 'When a modal dialog opens in React, keyboard focus must move inside it, Escape must close it, and focus must return to the trigger button upon closing.',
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
    {
      title: 'Inclusive Mobile App Accessibility (iOS & Android)',
      description: 'Design and build mobile apps that work seamlessly with VoiceOver, TalkBack, Dynamic Type, and switch access controls.',
      instructor: instructor._id,
      instructorName: 'Sarah Williams',
      thumbnail: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&auto=format&fit=crop&q=60',
      duration: '3 weeks',
      duration_hours: 5,
      level: 'intermediate',
      category: 'Mobile Development',
      rating: 4.8,
      enrolledCount: 640,
      accessibilityFeatures: ['Screen Reader Ready', 'Lesson Notes', 'Interactive Quizzes'],
      modules: [
        {
          title: 'Module 1: Mobile Screen Readers & Touch Targets',
          order: 1,
          lessons: [
            {
              title: 'VoiceOver, TalkBack & Accessible Touch Targets',
              type: 'video',
              duration: '12 min',
              duration_minutes: 12,
              content_url: 'https://www.youtube.com/watch?v=20SHvU2PKsM',
              lesson_notes: 'Mobile accessibility requires minimum 44x44pt (iOS) or 48x48dp (Android) touch targets, meaningful content descriptions, and logical swipe order for VoiceOver and TalkBack.',
              hasAudioDescription: true,
              order: 1,
              resources: [
                {
                  title: 'Mobile Accessibility Quick Checklist',
                  type: 'checklist',
                  description: 'Touch target sizes, Dynamic Type, and screen reader label guidelines.',
                  content: '1. Minimum touch target: 48x48dp / 44x44pt.\n2. Provide accessibilityLabel / contentDescription for icon buttons.\n3. Support text scaling up to 200% without truncation.',
                },
              ],
              quiz: {
                title: 'Mobile Accessibility Check',
                passing_score: 70,
                questions: [
                  {
                    question_text: 'What is the recommended minimum touch target size on Android Material Guidelines?',
                    options: [
                      { text: '48 x 48 dp', is_correct: true },
                      { text: '16 x 16 dp', is_correct: false },
                      { text: '24 x 24 dp', is_correct: false },
                    ],
                    explanation: '48 x 48 dp ensures comfortable tapping for users with motor impairments.',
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
      title: 'AI Tools & Voice-First Productivity Workflows',
      description: 'Leverage speech-to-text, AI summarization, screen-reader-friendly prompts, and hands-free automation to supercharge daily learning.',
      instructor: instructor._id,
      instructorName: 'James Chen',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=60',
      duration: '3 weeks',
      duration_hours: 5,
      level: 'beginner',
      category: 'AI & Assistive Tech',
      rating: 4.9,
      enrolledCount: 1210,
      accessibilityFeatures: ['Voice Controls', 'Text-to-Speech Ready', 'Lesson Notes'],
      modules: [
        {
          title: 'Module 1: Voice Prompts & Structured Summaries',
          order: 1,
          lessons: [
            {
              title: 'Designing Hands-Free AI Study Workflows',
              type: 'video',
              duration: '11 min',
              duration_minutes: 11,
              content_url: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
              lesson_notes: 'Combine browser speech recognition, structured bullet-point prompts, and audio readback to study complex technical topics without heavy typing.',
              hasAudioDescription: true,
              order: 1,
              resources: [
                {
                  title: 'Accessible Prompt Templates',
                  type: 'guide',
                  description: 'Prompt patterns for plain-language summaries and step-by-step breakdowns.',
                  content: 'Ask for concise headings, numbered steps, and plain-language definitions for faster audio scanning.',
                },
              ],
              quiz: {
                title: 'AI & Voice Workflows Quiz',
                passing_score: 70,
                questions: [
                  {
                    question_text: 'What output format makes AI responses easiest to scan with a screen reader?',
                    options: [
                      { text: 'Clear headings and concise numbered or bulleted lists', is_correct: true },
                      { text: 'Unformatted walls of text with ASCII tables', is_correct: false },
                      { text: 'All-caps paragraphs', is_correct: false },
                    ],
                    explanation: 'Structured headings and lists allow quick keyboard navigation between sections.',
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
      title: 'Cybersecurity Essentials & Accessible Authentication',
      description: 'Learn network security basics, phishing defense, password managers, passkeys, and WCAG-compliant accessible MFA flows.',
      instructor: instructor._id,
      instructorName: instructor.name,
      thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=60',
      duration: '4 weeks',
      duration_hours: 6,
      level: 'intermediate',
      category: 'Cybersecurity',
      rating: 4.8,
      enrolledCount: 770,
      accessibilityFeatures: ['Lesson Notes', 'Interactive Quizzes', 'Keyboard Focus'],
      modules: [
        {
          title: 'Module 1: Accessible Auth & Threat Awareness',
          order: 1,
          lessons: [
            {
              title: 'Passkeys, Password Managers & WCAG 2.2 Accessible Auth',
              type: 'video',
              duration: '13 min',
              duration_minutes: 13,
              content_url: 'https://www.youtube.com/watch?v=inWWhr5tnEA',
              lesson_notes: 'WCAG 2.2 Accessible Authentication avoids cognitive function tests by allowing password manager paste support, passkeys, and biometrics.',
              hasAudioDescription: true,
              order: 1,
              resources: [
                {
                  title: 'Accessible Authentication Checklist',
                  type: 'checklist',
                  description: 'Ensuring login and MFA flows work for everyone.',
                  content: '1. Never block paste in password fields.\n2. Support WebAuthn / passkeys.\n3. Avoid timed-out OTPs without extension options.',
                },
              ],
              quiz: {
                title: 'Accessible Security Quiz',
                passing_score: 70,
                questions: [
                  {
                    question_text: 'Why should login forms never disable pasting into the password field?',
                    options: [
                      { text: 'It blocks password managers and increases cognitive load for users', is_correct: true },
                      { text: 'It makes HTTPS stop working', is_correct: false },
                      { text: 'It disables CSS styling', is_correct: false },
                    ],
                    explanation: 'Password managers rely on pasting strong unique passwords without memorization.',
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
      title: 'Cloud Computing & Inclusive DevOps Foundations',
      description: 'Understand cloud architecture, containers, CI/CD pipelines, and automated accessibility linting in modern deployment workflows.',
      instructor: instructor._id,
      instructorName: 'James Chen',
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60',
      duration: '4 weeks',
      duration_hours: 6,
      level: 'intermediate',
      category: 'Cloud & DevOps',
      rating: 4.8,
      enrolledCount: 590,
      accessibilityFeatures: ['Code Examples', 'Lesson Notes', 'Interactive Quizzes'],
      modules: [
        {
          title: 'Module 1: Cloud Basics & Automated Checks',
          order: 1,
          lessons: [
            {
              title: 'Containers, CI Pipelines & Accessibility Gates',
              type: 'video',
              duration: '14 min',
              duration_minutes: 14,
              content_url: 'https://www.youtube.com/watch?v=M988_fsOSWo',
              lesson_notes: 'Integrating automated axe-core and Lighthouse accessibility checks directly into CI/CD pipelines prevents regressions before code reaches production.',
              hasAudioDescription: false,
              order: 1,
              resources: [
                {
                  title: 'CI Accessibility Check Example',
                  type: 'code',
                  description: 'Sample npm script to run automated accessibility audits.',
                  content: 'npx @axe-core/cli http://localhost:5173 --exit',
                },
              ],
              quiz: {
                title: 'Cloud & CI Accessibility Quiz',
                passing_score: 70,
                questions: [
                  {
                    question_text: 'What is a key benefit of running automated accessibility checks in CI/CD?',
                    options: [
                      { text: 'Catching regressions like missing labels or low contrast before deployment', is_correct: true },
                      { text: 'Replacing all manual keyboard testing completely', is_correct: false },
                      { text: 'Removing the need for semantic HTML', is_correct: false },
                    ],
                    explanation: 'Automated checks catch common regressions early while complementing manual testing.',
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
}
