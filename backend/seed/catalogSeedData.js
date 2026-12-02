export const LANGUAGES_SEED = [
  {
    code: 'en',
    name: 'English',
    native_name: 'English',
    flag_emoji: '🇺🇸',
    is_active: true,
    translations: {
      'nav.home': 'Home',
      'nav.about': 'About',
      'nav.features': 'Features',
      'nav.courses': 'Courses',
      'nav.community': 'Community',
      'nav.aiChat': 'AI Chat',
      'nav.signIn': 'Sign In',
      'nav.getStarted': 'Get Started',
    },
  },
  {
    code: 'es',
    name: 'Spanish',
    native_name: 'Español',
    flag_emoji: '🇪🇸',
    is_active: true,
    translations: {
      'nav.home': 'Inicio',
      'nav.about': 'Nosotros',
      'nav.features': 'Funciones',
      'nav.courses': 'Cursos',
      'nav.community': 'Comunidad',
      'nav.aiChat': 'Chat IA',
      'nav.signIn': 'Iniciar Sesión',
      'nav.getStarted': 'Comenzar',
    },
  },
  {
    code: 'fr',
    name: 'French',
    native_name: 'Français',
    flag_emoji: '🇫🇷',
    is_active: true,
    translations: {
      'nav.home': 'Accueil',
      'nav.about': 'À propos',
      'nav.features': 'Fonctionnalités',
      'nav.courses': 'Cours',
      'nav.community': 'Communauté',
      'nav.aiChat': 'Chat IA',
      'nav.signIn': 'Connexion',
      'nav.getStarted': 'Commencer',
    },
  },
  {
    code: 'hi',
    name: 'Hindi',
    native_name: 'हिन्दी',
    flag_emoji: '🇮🇳',
    is_active: true,
    translations: {
      'nav.home': 'होम',
      'nav.about': 'परिचय',
      'nav.features': 'विशेषताएँ',
      'nav.courses': 'कोर्स',
      'nav.community': 'समुदाय',
      'nav.aiChat': 'AI चैट',
      'nav.signIn': 'लॉग इन',
      'nav.getStarted': 'शुरू करें',
    },
  },
  {
    code: 'de',
    name: 'German',
    native_name: 'Deutsch',
    flag_emoji: '🇩🇪',
    is_active: true,
    translations: {
      'nav.home': 'Start',
      'nav.about': 'Über uns',
      'nav.features': 'Funktionen',
      'nav.courses': 'Kurse',
      'nav.community': 'Community',
      'nav.aiChat': 'KI-Chat',
      'nav.signIn': 'Anmelden',
      'nav.getStarted': 'Loslegen',
    },
  },
  {
    code: 'ja',
    name: 'Japanese',
    native_name: '日本語',
    flag_emoji: '🇯🇵',
    is_active: true,
    translations: {
      'nav.home': 'ホーム',
      'nav.about': '概要',
      'nav.features': '機能',
      'nav.courses': 'コース',
      'nav.community': 'コミュニティ',
      'nav.aiChat': 'AIチャット',
      'nav.signIn': 'ログイン',
      'nav.getStarted': '始める',
    },
  },
];

export const BADGE_DEFINITIONS_SEED = [
  { badgeId: 'b1', name: 'First Steps', description: 'Complete your first lesson', icon: 'Star', order: 1 },
  { badgeId: 'b2', name: 'Quick Learner', description: 'Complete 2+ lessons in a day or earn 500+ XP', icon: 'Zap', order: 2 },
  { badgeId: 'b3', name: 'Streak Master', description: 'Maintain a 7-day learning streak', icon: 'Flame', order: 3 },
  { badgeId: 'b4', name: 'Course Champion', description: 'Complete a full course', icon: 'Trophy', order: 4 },
  { badgeId: 'b5', name: 'Community Helper', description: 'Post or reply in the community forum', icon: 'Award', order: 5 },
  { badgeId: 'b6', name: 'Quiz Perfectionist', description: 'Score 100% on a lesson quiz', icon: 'Target', order: 6 },
];

export const REWARD_ITEMS_SEED = [
  { rewardId: 'r1', name: 'Premium Course Access', description: 'Unlock exclusive accessibility masterclasses', cost: 5000, icon: 'Gift', order: 1 },
  { rewardId: 'r2', name: 'Custom Profile Badge', description: 'Display a golden champion flair on your profile', cost: 2000, icon: 'Medal', order: 2 },
  { rewardId: 'r3', name: 'Certificate Frame', description: 'Special embossed border on earned certificates', cost: 3000, icon: 'Award', order: 3 },
  { rewardId: 'r4', name: 'Theme Pack Unlock', description: 'Extra high-contrast & warm reading themes', cost: 1500, icon: 'Star', order: 4 },
];

export const TESTIMONIALS_SEED = [
  {
    name: 'Emily Rodriguez',
    role: 'Software Developer',
    avatar: '👩‍💻',
    content: "As someone with dyslexia, I've always struggled with online courses. BeyonDextra's dyslexia-friendly fonts and text-to-speech changed everything. I finally completed my first programming certification!",
    rating: 5,
    disability: 'Dyslexia',
    order: 1,
  },
  {
    name: 'Marcus Thompson',
    role: 'Data Analyst',
    avatar: '👨‍🦯',
    content: 'The screen reader optimization is incredible. Every element is properly labeled, and the keyboard navigation is flawless. This is how all education platforms should be built.',
    rating: 5,
    disability: 'Visual Impairment',
    order: 2,
  },
  {
    name: 'Aisha Patel',
    role: 'UX Designer',
    avatar: '👩‍🎨',
    content: 'The sign language videos and accurate captions made learning web design accessible for me. I never felt left behind in any lesson.',
    rating: 5,
    disability: 'Deaf',
    order: 3,
  },
  {
    name: 'David Kim',
    role: 'Project Manager',
    avatar: '👨‍💼',
    content: 'Voice navigation and the distraction-free mode help me focus despite my ADHD. The cognitive-friendly design makes complex topics manageable.',
    rating: 5,
    disability: 'ADHD',
    order: 4,
  },
];

export const PLAYLISTS_SEED = [
  {
    playlistId: 'pl-web-1',
    tags: ['web', 'html', 'css', 'frontend', 'accessibility', 'wcag'],
    title: 'Accessible Web Development (HTML, CSS, ARIA & WCAG)',
    description: 'Learn semantic HTML5, accessible ARIA attributes, keyboard navigation, and responsive CSS Grid/Flexbox.',
    thumbnail: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'SuperSimpleDev & Web Dev Simplified',
    videoCount: 2,
    videos: [
      {
        videoId: 'mU6anWqZJcc',
        title: 'Learn HTML5 and CSS3 From Scratch - Full Course',
        description: 'A complete guide to semantic markup, flexbox, grid, and accessible color schemes.',
        thumbnail: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'freeCodeCamp.org',
      },
      {
        videoId: '3elGSZSWTbM',
        title: 'Web Accessibility & ARIA Landmarks Explained',
        description: 'Building screen-reader friendly navigation, forms, and interactive modals.',
        thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60',
        position: 2,
        channelTitle: 'Kevin Powell',
      },
    ],
  },
  {
    playlistId: 'pl-react-1',
    tags: ['react', 'javascript', 'js', 'typescript', 'web', 'frontend'],
    title: 'React JS & Modern JavaScript Complete Path',
    description: 'Master React hooks, state management, component architecture, and accessible UI patterns.',
    thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'freeCodeCamp.org',
    videoCount: 2,
    videos: [
      {
        videoId: 'bMknfKXIFA8',
        title: 'React Course - Beginner Tutorial for React JavaScript Library',
        description: 'Learn React components, props, hooks, and accessible forms step-by-step.',
        thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'freeCodeCamp.org',
      },
      {
        videoId: 'PkZNo7MFNFg',
        title: 'Learn JavaScript - Full Course for Beginners',
        description: 'JavaScript essentials including variables, arrays, objects, and async patterns.',
        thumbnail: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=800&auto=format&fit=crop&q=60',
        position: 2,
        channelTitle: 'freeCodeCamp.org',
      },
    ],
  },
  {
    playlistId: 'pl-python-1',
    tags: ['python', 'programming', 'coding', 'automation', 'algorithms'],
    title: 'Python for Beginners - Full Course with Practical Projects',
    description: 'Comprehensive introduction to Python programming with step-by-step code walkthroughs and captions.',
    thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'freeCodeCamp.org',
    videoCount: 3,
    videos: [
      {
        videoId: 'rfscVS0vtbw',
        title: 'Learn Python - Full Course for Beginners',
        description: 'Learn Python programming covering variables, loops, functions, and OOP.',
        thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'freeCodeCamp.org',
      },
      {
        videoId: '_uQrJ0TkZlc',
        title: 'Python Tutorial for Beginners - Programming with Mosh',
        description: 'Deep dive into Python fundamentals with closed captions and clear examples.',
        thumbnail: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&auto=format&fit=crop&q=60',
        position: 2,
        channelTitle: 'Programming with Mosh',
      },
      {
        videoId: 'kqtD5dpn9C8',
        title: 'Python for Beginners - Learn Python in 1 Hour',
        description: 'Fast, clear introduction to Python syntax and problem solving.',
        thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60',
        position: 3,
        channelTitle: 'Programming with Mosh',
      },
    ],
  },
  {
    playlistId: 'pl-ds-1',
    tags: ['data', 'science', 'machine', 'learning', 'ai', 'pandas', 'analytics'],
    title: 'Data Science & Machine Learning Foundations',
    description: 'Explore data analysis, Pandas, NumPy, visualization, and ethical machine learning.',
    thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'freeCodeCamp.org',
    videoCount: 2,
    videos: [
      {
        videoId: 'ua-CiDNNj30',
        title: 'Learn Data Science Tutorial - Full Course for Beginners',
        description: 'Statistics, data visualization, Python data tools, and storytelling with data.',
        thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'freeCodeCamp.org',
      },
      {
        videoId: 'NWONeJKn6kc',
        title: 'Machine Learning Course for Beginners',
        description: 'Supervised and unsupervised learning explained intuitively.',
        thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=60',
        position: 2,
        channelTitle: 'freeCodeCamp.org',
      },
    ],
  },
  {
    playlistId: 'pl-ux-1',
    tags: ['ux', 'ui', 'design', 'figma', 'inclusive', 'accessibility'],
    title: 'Inclusive UX Design & Accessibility Heuristics',
    description: 'Designing empathetic interfaces for users with visual, auditory, motor, and cognitive disabilities.',
    thumbnail: 'https://images.unsplash.com/photo-1581291518655-9523c93269c3?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'DesignCourse & freeCodeCamp',
    videoCount: 2,
    videos: [
      {
        videoId: 'c9Wg6Cb_YlU',
        title: 'UI / UX Design Tutorial – Wireframe, Mockup & Prototype',
        description: 'High-contrast design, color blindness checks, and screen-reader navigable hierarchies.',
        thumbnail: 'https://images.unsplash.com/photo-1581291518655-9523c93269c3?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'freeCodeCamp.org',
      },
      {
        videoId: 'FTFaQWZBqQ8',
        title: 'Figma UI Design Tutorial: Get Started in 24 Minutes',
        description: 'Build accessible design systems with reusable components and proper contrast tokens.',
        thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&auto=format&fit=crop&q=60',
        position: 2,
        channelTitle: 'AJ&Smart',
      },
    ],
  },
  {
    playlistId: 'pl-mkt-1',
    tags: ['marketing', 'digital', 'seo', 'business', 'career'],
    title: 'Digital Marketing, SEO & Inclusive Content Strategy',
    description: 'Learn accessible content creation, SEO best practices, alt-text optimization, and analytics.',
    thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60',
    channelTitle: 'Simplilearn & HubSpot',
    videoCount: 1,
    videos: [
      {
        videoId: 'bixR-KIJKYM',
        title: 'Digital Marketing Full Course - Learn Digital Marketing',
        description: 'SEO, social media accessibility, content strategy, and campaign analytics.',
        thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60',
        position: 1,
        channelTitle: 'Simplilearn',
      },
    ],
  },
];

export const KNOWLEDGE_ARTICLES_SEED = [
  {
    title: 'WCAG 2.2 POUR Principles & Contrast Ratios',
    slug: 'wcag-pour-contrast',
    category: 'Accessibility',
    tags: ['wcag', 'pour', 'contrast', 'color', 'accessibility', 'aaa', 'aa'],
    summary: 'Complete guide to Perceivable, Operable, Understandable, Robust design and WCAG contrast targets.',
    content:
      'WCAG 2.2 rests on four pillars (POUR):\n1. Perceivable: Provide alt text for images, verbatim transcripts, captions, and at least 4.5:1 contrast for normal body text (3:1 for large text, 7:1 for AAA).\n2. Operable: Support full keyboard Tab/Shift+Tab/Enter/Esc navigation with visible focus indicators and zero keyboard traps.\n3. Understandable: Use clear copy, consistent menus, and explicit form validation messages linked via aria-describedby.\n4. Robust: Write valid semantic HTML5 (<header>, <nav>, <main>, <button>) so assistive technologies parse interfaces reliably.',
    codeExample:
      '/* Accessible focus indicator */\nbutton:focus-visible {\n  outline: 3px solid #0ea5e9;\n  outline-offset: 2px;\n}',
    relatedRoute: '/wcag',
  },
  {
    title: 'Screen Reader Shortcuts (NVDA, JAWS & VoiceOver)',
    slug: 'screen-reader-shortcuts',
    category: 'Assistive Technology',
    tags: ['screen reader', 'nvda', 'jaws', 'voiceover', 'shortcuts', 'blind', 'keyboard', 'aria'],
    summary: 'Essential browse-mode keyboard shortcuts and developer rules for screen reader compatibility.',
    content:
      'Screen reader power users navigate pages structurally rather than visually:\n• NVDA / JAWS Browse Mode: H = Next Heading, Shift+H = Previous Heading, D = Next Landmark, F = Next Form Field, K = Next Link, Insert+F7 = Elements List.\n• VS Code Accessibility: Press Alt+F1 for Accessibility Help and enable Screen Reader Mode for audio breakpoint/error cues.\n• macOS VoiceOver: Cmd+F5 toggles VoiceOver; Ctrl+Option+U opens the Web Rotor for headings, landmarks, and links.',
    codeExample:
      '<main aria-label="Course Content">\n  <div role="status" aria-live="polite">Lesson progress saved!</div>\n</main>',
    relatedRoute: '/assistive-tech',
  },
  {
    title: 'Accessible Modals, Focus Trapping & ARIA in React',
    slug: 'accessible-react-modals',
    category: 'Web Development',
    tags: ['react', 'modal', 'dialog', 'focus', 'aria', 'accessibility', 'components', 'javascript'],
    summary: 'How to manage keyboard focus, Escape closing, and ARIA attributes when building React modals.',
    content:
      'When an accessible React modal opens:\n1. Move keyboard focus inside the dialog (usually the heading or first interactive input).\n2. Trap Tab cycling inside the modal while it is open and mark background content inert/aria-hidden.\n3. Close cleanly when pressing the Escape key.\n4. Return keyboard focus back to the exact trigger button that opened the modal when it closes.\n5. Label the dialog with role="dialog", aria-modal="true", and aria-labelledby.',
    codeExample:
      'useEffect(() => {\n  const onKeyDown = (e: KeyboardEvent) => {\n    if (e.key === "Escape") onClose();\n  };\n  window.addEventListener("keydown", onKeyDown);\n  return () => window.removeEventListener("keydown", onKeyDown);\n}, [onClose]);',
    relatedRoute: '/courses',
  },
  {
    title: 'Accessible Forms & Error Announcements in React',
    slug: 'accessible-react-forms',
    category: 'Web Development',
    tags: ['form', 'validation', 'aria-describedby', 'aria-invalid', 'react', 'label', 'input'],
    summary: 'Connecting labels, validation errors, and live announcements cleanly in React forms.',
    content:
      'Every input needs an explicit <label htmlFor="...">. On validation failure, set aria-invalid="true" on the input, render the error message with a stable id (e.g. id="email-error"), and connect it using aria-describedby="email-error". Wrap summary alerts in role="alert" or aria-live="polite" so screen readers announce errors immediately.',
    codeExample:
      '<label htmlFor="email">Email</label>\n<input id="email" aria-invalid={!!err} aria-describedby={err ? "email-error" : undefined} />\n{err && <p id="email-error" role="alert">{err}</p>}',
    relatedRoute: '/community',
  },
  {
    title: 'Python Foundations: Clean Syntax, Functions & Data Structures',
    slug: 'python-foundations',
    category: 'Python & Programming',
    tags: ['python', 'function', 'def', 'list', 'dictionary', 'loop', 'indentation', 'coding'],
    summary: 'Core Python building blocks designed for high readability with screen readers and Braille displays.',
    content:
      'Python uses consistent 4-space indentation instead of curly braces to define code blocks, making logic straightforward to follow audibly:\n• Variables store values dynamically (xp = 250).\n• Lists ([10, 20, 30]) store ordered, mutable sequences.\n• Dictionaries ({"role": "learner", "xp": 250}) store key-value pairs for O(1) lookup.\n• Functions use "def greet(name):" with clear docstrings and explicit return values.',
    codeExample:
      'def calculate_average(scores: list[int]) -> float:\n    """Return average quiz score."""\n    return sum(scores) / len(scores) if scores else 0.0',
    relatedRoute: '/courses',
  },
  {
    title: 'Sign Language PiP, Transcripts & Audio Accessibility on BeyonDextra',
    slug: 'sign-language-pip-guide',
    category: 'Platform Guide',
    tags: ['sign language', 'asl', 'pip', 'transcript', 'captions', 'deaf', 'video', 'tts', 'speech'],
    summary: 'How to use BeyonDextra Sign Language Picture-in-Picture, transcripts, TTS, and voice commands.',
    content:
      'Inside any BeyonDextra Lesson Player:\n• Toggle the Sign Language PiP button in the video controls to show a synchronized Sign Language interpreter video track alongside the main lesson.\n• Adjust playback speed (0.5x to 2x) — both the main video and sign language video stay synchronized.\n• Open the Transcript tab below the video and click "Listen" to read the transcript aloud via Web Speech API Text-to-Speech.\n• Open the Resources tab to read or download lesson study guides and checklists.',
    codeExample: '',
    relatedRoute: '/features',
  },
  {
    title: 'Dyslexia-Friendly Typography, High Contrast & Cognitive Support',
    slug: 'dyslexia-contrast-settings',
    category: 'Platform Guide',
    tags: ['dyslexia', 'opendyslexic', 'font', 'high contrast', 'colorblind', 'large text', 'spacing', 'motion', 'adhd'],
    summary: 'How BeyonDextra visual, reading, and cognitive accessibility presets work and sync to MongoDB.',
    content:
      'Open the Accessibility Panel from the top header (or Settings / Profile → Accessibility) to customize:\n• High Contrast Mode & Colorblind-Friendly mode for visual clarity.\n• Dyslexia-Friendly Font (OpenDyslexic), Large Text scaling, and Increased Letter/Word Spacing.\n• Reduce Motion to disable distracting animations.\n• Focus Highlight for clear keyboard outlines.\nWhen signed in, every toggle automatically saves to your MongoDB user profile via PATCH /api/users/accessibility.',
    codeExample: '',
    relatedRoute: '/settings',
  },
  {
    title: 'Accessible Data Visualization & Colorblind-Safe Charts',
    slug: 'accessible-data-viz',
    category: 'Data Science',
    tags: ['data science', 'chart', 'visualization', 'colorblind', 'table', 'alt text', 'analytics'],
    summary: 'Designing charts and dashboards everyone can interpret regardless of vision.',
    content:
      'Never rely solely on color to distinguish chart series:\n1. Use colorblind-safe palettes (Okabe-Ito or Viridis) paired with direct labels, patterns, or markers.\n2. Provide a concise text takeaway summarizing the key trend.\n3. Include an accessible HTML data table or CSV download alongside visual charts so screen reader users can inspect exact numbers.',
    codeExample: '',
    relatedRoute: '/courses',
  },
];

export const SITE_CONTENT_SEED = [
  {
    key: 'about',
    badge: 'About Us',
    title: 'Education That Includes Everyone',
    subtitle:
      'BeyonDextra was born from a simple belief: everyone deserves access to world-class education, regardless of their abilities or learning differences.',
    data: {
      missionParagraph1:
        "To transform online education by creating the most accessible, inclusive, and empowering learning platform in the world. We believe that disability is not inability—it's simply a different way of learning.",
      missionParagraph2:
        'Every design decision, every feature, and every piece of content is created with accessibility as the foundation, not an afterthought.',
      values: [
        { icon: 'Heart', title: 'Empathy First', description: 'We design every feature with deep understanding of diverse learning needs.' },
        { icon: 'Users', title: 'Inclusive Community', description: 'Everyone belongs here, regardless of ability, background, or learning style.' },
        { icon: 'Globe', title: 'Universal Access', description: 'Education should have no barriers—geographic, physical, or cognitive.' },
        { icon: 'Award', title: 'Excellence', description: 'We maintain the highest standards in both content quality and accessibility.' },
      ],
      team: [
        { name: 'Dr. Maya Patel', role: 'CEO & Founder', avatar: '👩‍⚕️', bio: 'Former accessibility researcher at MIT' },
        { name: 'James Chen', role: 'CTO', avatar: '👨‍💻', bio: 'Built accessible systems at Google' },
        { name: 'Sarah Williams', role: 'Head of Accessibility', avatar: '👩‍🦯', bio: 'Blind accessibility advocate & engineer' },
        { name: 'Marcus Johnson', role: 'Head of Content', avatar: '👨‍🏫', bio: 'Special education expert, 15+ years' },
      ],
      milestones: [
        { year: '2020', event: 'BeyonDextra founded with a mission to democratize accessible education' },
        { year: '2022', event: 'Launched synchronized Sign Language PiP and OpenDyslexic reading modes' },
        { year: '2024', event: 'Achieved WCAG 2.2 AAA compliance across core learning journeys' },
        { year: '2026', event: 'Full MERN architecture with MongoDB-grounded AI Tutor and live gamification' },
      ],
    },
  },
  {
    key: 'features',
    badge: 'Features',
    title: 'Built for Accessibility',
    subtitle: 'Every feature is designed with inclusivity at its core. Explore our comprehensive accessibility tools and platform capabilities.',
    data: {
      accessibilityFeatures: [
        {
          category: 'Visual Accessibility',
          icon: 'Eye',
          features: [
            'High contrast mode with persistent MongoDB sync',
            'Screen reader optimization (NVDA, JAWS, VoiceOver)',
            'Adjustable text sizes and increased letter spacing',
            'Focus indicators for keyboard navigation',
            'Color blind friendly palettes',
          ],
        },
        {
          category: 'Hearing Support',
          icon: 'Ear',
          features: [
            'Synchronized Sign Language PiP video overlay',
            'Full verbatim transcripts with Text-to-Speech',
            'Downloadable study guides & checklists',
            'Adjustable playback speed (0.5x - 2x)',
          ],
        },
        {
          category: 'Cognitive Support',
          icon: 'Brain',
          features: [
            'OpenDyslexic typography toggle',
            'Reduce Motion mode for vestibular comfort',
            'Progress indicators and short modular lessons',
            'AI Study Tutor with grounded step-by-step explanations',
          ],
        },
        {
          category: 'Motor Accessibility',
          icon: 'Hand',
          features: [
            'Full keyboard navigation & skip links',
            'Voice input (Speech-to-Text) in AI Chat',
            'Generous interactive click targets',
            'Predictable, consistent layout landmarks',
          ],
        },
      ],
      platformFeatures: [
        { icon: 'Video', title: 'Adaptive Video Player', description: 'Customizable playback with synchronized sign language PiP and speed controls.' },
        { icon: 'FileText', title: 'Multi-Format Content', description: 'Every lesson includes video, verbatim transcripts, downloadable resources, and quizzes.' },
        { icon: 'BookOpen', title: 'MongoDB-Grounded AI Tutor', description: 'Ask questions and get accurate answers directly from live courses, guides, and your progress.' },
        { icon: 'MessageSquare', title: 'Accessible Community', description: 'Peer-to-peer forum with upvotes, solved answers, and XP rewards.' },
        { icon: 'Award', title: 'Gamification & Certificates', description: 'Earn XP, unlock badges, climb the leaderboard, and download verified certificates.' },
        { icon: 'Shield', title: 'Persistent Preferences', description: 'Your accessibility profile follows you automatically across devices.' },
      ],
    },
  },
  {
    key: 'page:pricing',
    badge: 'Pricing',
    title: 'Accessible Education for Everyone',
    subtitle: 'All core courses, accessibility tools, AI tutoring, and community features are free for learners.',
    data: {
      sections: [
        {
          heading: 'Free Learner Access ($0)',
          body: 'Every individual learner receives unlimited access to inclusive courses, Sign Language PiP, transcripts, and quizzes.',
          bullets: [
            'Full access to all platform courses and YouTube playlist quizzes',
            'Complete WCAG 2.2 accessibility customization suite',
            'MongoDB-grounded AI Study Tutor with voice input and Text-to-Speech',
            'Verified completion certificates & gamified XP rewards',
          ],
        },
        {
          heading: 'Institutional & University Partnerships',
          body: 'Deploying BeyonDextra for a campus or accessibility center? Reach out via our Contact page for custom cohorts and instructor tools.',
        },
      ],
    },
  },
  {
    key: 'page:careers',
    badge: 'Careers',
    title: 'Build the Future of Inclusive Learning',
    subtitle: 'Join engineers, educators, and accessibility advocates creating barrier-free education.',
    data: {
      sections: [
        {
          heading: 'Open Roles',
          body: 'We welcome applicants with lived experience of disability and assistive technologies.',
          bullets: [
            'Senior Accessibility Frontend Engineer (Remote)',
            'Curriculum Designer — Inclusive Tech & Sign Language Media',
            'AI & Speech Accessibility Specialist',
          ],
        },
      ],
    },
  },
  {
    key: 'page:blog',
    badge: 'Blog',
    title: 'Insights on Universal Design & EdTech',
    subtitle: 'Guides, engineering deep dives, and stories from our global learner community.',
    data: {
      sections: [
        {
          heading: 'Designing Video Players with Synchronized Sign Language PiP',
          body: 'How dual-stream synchronization ensures Deaf and hard-of-hearing learners never miss visual nuance while reading captions.',
        },
        {
          heading: 'WCAG 2.2 AAA Contrast & Cognitive Load Reduction',
          body: 'Practical techniques for pairing OpenDyslexic typography, generous line spacing, and reduced-motion presets.',
        },
      ],
    },
  },
  {
    key: 'page:contact',
    badge: 'Contact Us',
    title: 'Get in Touch With Our Team',
    subtitle: 'Have a question, partnership idea, or feedback? Send us a message and our team will respond shortly.',
    data: { sections: [], showForm: 'contact' },
  },
  {
    key: 'page:accessibility',
    badge: 'Accessibility Statement',
    title: 'Our Commitment to Universal Access',
    subtitle: 'BeyonDextra is built from the ground up to conform with WCAG 2.2 Level AA and AAA guidelines.',
    data: {
      sections: [
        {
          heading: 'Platform Accessibility Standards',
          body: 'We continuously test with keyboard-only navigation, NVDA, JAWS, VoiceOver, and automated contrast auditors.',
          bullets: [
            'High-Contrast and Colorblind-Friendly visual modes',
            'OpenDyslexic typography, Large Text scaling, and Increased Spacing',
            'Synchronized Sign Language PiP and verbatim transcripts',
            'Full keyboard navigation with visible focus indicators',
          ],
        },
      ],
    },
  },
  {
    key: 'page:wcag',
    badge: 'WCAG 2.2 Compliance',
    title: 'How BeyonDextra Implements WCAG 2.2',
    subtitle: 'A transparent breakdown of Perceivable, Operable, Understandable, and Robust safeguards.',
    data: {
      sections: [
        {
          heading: 'POUR Engineering Checklist',
          body: 'Every component and page is engineered around the four pillars of WCAG 2.2.',
          bullets: [
            'Perceivable: Alt text, transcripts, captions, Sign Language video tracks, and 7:1 high-contrast mode.',
            'Operable: Skip-to-content link, logical Tab order, Escape-to-close dialogs, and Reduce Motion.',
            'Understandable: Consistent navigation, clear error descriptions, and plain-language quizzes.',
            'Robust: Semantic HTML landmarks and ARIA live regions.',
          ],
        },
      ],
    },
  },
  {
    key: 'page:assistive-tech',
    badge: 'Assistive Tech Support',
    title: 'Compatible Screen Readers, Braille & Voice Tools',
    subtitle: 'Recommended configurations for the smoothest learning experience on BeyonDextra.',
    data: {
      sections: [
        {
          heading: 'Tested Assistive Technologies',
          body: 'BeyonDextra works seamlessly across desktop and mobile assistive ecosystems.',
          bullets: [
            'Screen Readers: NVDA (Windows), JAWS, VoiceOver (macOS/iOS), TalkBack (Android)',
            'Voice & Dictation: Built-in Web Speech API STT/TTS in AI Chat and Transcript reader',
            'Motor Support: Full keyboard navigation and switch-friendly click targets',
          ],
        },
      ],
    },
  },
  {
    key: 'page:accommodations',
    badge: 'Request Accommodation',
    title: 'Need a Custom Learning Accommodation?',
    subtitle: 'Tell us what format, assistive support, or caption/Braille resource will help you succeed.',
    data: { sections: [], showForm: 'accommodation' },
  },
  {
    key: 'page:privacy',
    badge: 'Legal',
    title: 'Privacy Policy',
    subtitle: 'Your learning data and accessibility preferences belong solely to you.',
    data: {
      sections: [
        {
          heading: 'Data Protection & Preferences',
          body: 'We store only the account details, course progress, and accessibility preferences needed to personalize your learning experience. Accessibility settings are never sold or shared with third-party advertisers.',
        },
      ],
    },
  },
  {
    key: 'page:terms',
    badge: 'Legal',
    title: 'Terms of Service',
    subtitle: 'Clear, plain-language terms for learners, instructors, and community members.',
    data: {
      sections: [
        {
          heading: 'Respectful & Inclusive Community',
          body: 'All participants agree to foster a supportive, harassment-free, and accessible learning environment across discussions and live events.',
        },
      ],
    },
  },
  {
    key: 'page:cookies',
    badge: 'Legal',
    title: 'Cookie & Local Storage Policy',
    subtitle: 'How BeyonDextra remembers your accessibility settings and authentication state.',
    data: {
      sections: [
        {
          heading: 'Essential Storage Only',
          body: 'We use local storage solely to persist your preferred language, accessibility mode toggles, and authentication token so your preferred reading layout loads immediately on every visit.',
        },
      ],
    },
  },
];
