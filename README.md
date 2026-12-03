# BeyonDextra — Inclusive Digital Learning Platform

**Live Deployment:** https://beyondextra.vercel.app/

## i. Project Description and Features

### Project Description
**BeyonDextra** is a MERN-stack (MongoDB, Express.js, React, Node.js) accessible digital learning platform built with React TypeScript, Tailwind CSS, and Three.js to empower learners with physical, sensory, or cognitive disabilities. It combines structured and YouTube-powered courses with persistent accessibility profiles, hands-free voice navigation and quizzes, a 3D ASL fingerspelling avatar, offline study packs, gamification, an AI learning assistant, and a moderated community forum.

### Key Features
- **Accessibility & Adaptive Reading Engine**: High-contrast mode, colorblind-friendly mode, dyslexia-friendly typography (`OpenDyslexic`), adjustable font scaling, letter/line spacing, reduced motion, and focus indicators synced to MongoDB (`PATCH /api/users/accessibility`).
- **Voice Input & Audio Output (Web Speech API)**: Chunked Text-to-Speech (TTS) with locale support, live Speech-to-Text (STT) dictation bar, voice-controlled header navigation, and an interactive **Voice Study Mode** for hands-free lesson review and voice quizzes.
- **3D Sign Language Avatar & ISL Support**: Three.js (`@react-three/fiber`) Picture-in-Picture 3D ASL fingerspelling avatar (`A–Z`, `0–9`) plus Indian Sign Language (ISL) topic explanations.
- **Courses, YouTube Integration & Offline Study Packs**: Course catalog with search, filtering, and pagination; chapter-wise YouTube playlist import; content-aware quiz generation from video metadata/captions; and downloadable `.html`/`.txt` offline study packs with transcripts.
- **Authentication & Role-Based Access Control (RBAC)**: JWT + `bcryptjs` email/password authentication, Google OAuth 2.0 sign-in flow, and protected routes for `learner`, `instructor`, and `admin` roles.
- **AI Learning Assistant, Gamification & Community Forum**: MongoDB-persisted AI tutor chat conversations, XP/levels/streaks/badges/daily challenges/rewards shop, public XP leaderboard, career pathways, instructor dashboard, admin management console, and moderated community discussions.

---

## ii. Installation and Execution Instructions

### Prerequisites
- **Node.js** v18 or higher (`npm` included)
- **MongoDB** (Local Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string)

### 1. Clone and Install Dependencies
```bash
git clone https://github.com/nigamsanghvi/BeyonDextra.git
cd BeyonDextra

# Install frontend and root dependencies
npm install

# Install backend dependencies
npm --prefix backend install
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and update values as needed (see **Section v**):
```powershell
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
```
```bash
# macOS / Linux
cp backend/.env.example backend/.env
```

### 3. Seed or Import the Database (Optional)
On startup against an empty database, the backend automatically initializes the starter catalog. To populate full demo users, courses, threads, badges, rewards, and events (clears existing collections first):
```bash
npm run seed
```
To export or import a JSON database snapshot (`backend/seed/snapshot.json`):
```bash
npm run db:export
npm run db:import
```

### 4. Run the Application

**Option A — Unified Development Server (Frontend + Embedded Express API on port `5173`)**:
```bash
npm run dev
```

**Option B — Separate Backend and Frontend Servers**:
```bash
# Terminal 1: Start Express API backend (http://localhost:5000)
npm run server

# Terminal 2: Start Vite React frontend (http://localhost:5173)
npm run client
```

**Production Build & Standalone Server**:
```bash
npm run build
npm run server:start
```

**Automated API Test Suite**:
```bash
# Against standalone backend (http://localhost:5000/api)
npm run test:api
```

---

## iii. Project Structure

```text
BeyonDextra/
├── backend/
│   ├── config/
│   │   └── db.js                                    # Mongoose connection & starter catalog initialization
│   ├── controllers/
│   │   ├── adminController.js                       # Admin overview, users, tickets & settings
│   │   ├── authController.js                        # Register, login, JWT & Google OAuth 2.0
│   │   ├── chatController.js                        # AI tutor conversations & messages
│   │   ├── communityController.js                   # Threads, replies, likes, reports & moderation
│   │   ├── courseController.js                      # Courses, quizzes, YouTube import & study packs
│   │   ├── lessonController.js                      # Lesson progress, watch-time & notes
│   │   ├── platformController.js                    # Stats, languages, events, YouTube & support
│   │   └── userController.js                        # Profile, accessibility, gamification & leaderboard
│   ├── middleware/
│   │   ├── authMiddleware.js                        # JWT verification middleware (protect)
│   │   ├── errorMiddleware.js                       # 404 & centralized error handler
│   │   ├── loggerMiddleware.js                      # Custom request logger middleware
│   │   └── roleMiddleware.js                        # Role-based access control (authorize)
│   ├── models/
│   │   ├── ChatConversation.js                      # AI chat threads schema
│   │   ├── CommunityThread.js                       # Community threads, replies & reports schema
│   │   ├── Course.js                                # Courses, modules, lessons & quizzes schema
│   │   ├── Enrollment.js                            # Enrollments, lesson progress, notes & quiz attempts
│   │   ├── Event.js                                 # Workshops & RSVPs schema
│   │   ├── GamificationCatalog.js                   # BadgeDefinition & RewardItem schemas
│   │   ├── KnowledgeArticle.js                      # Knowledge base articles schema
│   │   ├── Language.js                              # Supported languages schema
│   │   ├── PlatformSettings.js                      # Platform settings schema
│   │   ├── Playlist.js                              # Cached YouTube playlists & chapters schema
│   │   ├── SiteContent.js                           # Dynamic site copy schema
│   │   ├── SupportTicket.js                         # Support & accommodation requests schema
│   │   ├── Testimonial.js                           # Learner testimonials schema
│   │   └── User.js                                  # Users, OAuth ID, XP, badges & accessibility schema
│   ├── public/                                      # Static files served at /static & /uploads
│   ├── routes/
│   │   ├── adminRoutes.js                           # /api/admin routes
│   │   ├── authRoutes.js                            # /api/auth routes
│   │   ├── chatRoutes.js                            # /api/chat routes
│   │   ├── communityRoutes.js                       # /api/community routes
│   │   ├── courseRoutes.js                          # /api/courses routes
│   │   ├── platformRoutes.js                        # /api/platform routes
│   │   └── userRoutes.js                            # /api/users routes
│   ├── scripts/
│   │   ├── exportDb.js                              # Export MongoDB collections to snapshot.json
│   │   └── importDb.js                              # Import snapshot.json into MongoDB
│   ├── seed/
│   │   ├── catalogSeedData.js                       # Seed records for badges, rewards, events & languages
│   │   ├── seedData.js                              # Full database seeder script
│   │   ├── snapshot.json                            # Shared JSON database snapshot
│   │   └── starterCatalog.js                        # Auto-seeded starter courses
│   ├── tests/
│   │   ├── BeyonDextra_API_Postman_Collection.json  # Postman API test collection
│   │   └── testApi.js                               # Automated Node API test runner
│   ├── utils/
│   │   ├── aiTutorFormatter.js                      # Structured AI tutor reply formatter
│   │   ├── gamificationHelper.js                    # XP, level, streak & badge helpers
│   │   ├── lessonConcepts.js                        # Lesson key-concept extractor
│   │   ├── studyPackBuilder.js                      # Offline Study Pack (.html/.txt) builder
│   │   ├── youtubeFetcher.js                        # YouTube durations, chapters & captions fetcher
│   │   └── youtubeQuizGenerator.js                  # Content-aware YouTube quiz generator
│   ├── .env.example                                 # Backend environment-variable template
│   ├── app.js                                       # Express app, middleware stack & route mounting
│   ├── package.json                                 # Backend dependencies & scripts
│   └── server.js                                    # Standalone Express HTTP server entry point
│
├── src/
│   ├── components/
│   │   ├── 3d/                                      # Three.js HeroScene
│   │   ├── accessibility/                           # AccessibilityPanel, AccessibilityToggle & SpeechDictationBar
│   │   ├── auth/                                    # GoogleAuthButton
│   │   ├── brand/                                   # Brand Logo
│   │   ├── chat/                                    # VoiceControls & MarkdownMessage
│   │   ├── landing/                                 # Landing page sections (Hero, Features, Courses, CTA, etc.)
│   │   ├── language/                                # LanguageSelector
│   │   ├── layout/                                  # Header, Footer & Layout
│   │   ├── quiz/                                    # QuizPlayer & VoiceStudyMode
│   │   ├── ui/                                      # Reusable accessible UI primitives
│   │   ├── video/                                   # VideoPlayer, SignLanguageAvatar3D & IslExplanation
│   │   ├── ErrorBoundary.tsx                        # React error boundary
│   │   └── NavLink.tsx                              # Navigation link wrapper
│   ├── contexts/
│   │   ├── AccessibilityContext.tsx                 # Global accessibility state & speech sync
│   │   ├── AuthContext.tsx                          # JWT & Google OAuth session state
│   │   └── LanguageContext.tsx                      # Multi-language localization context
│   ├── data/
│   │   └── languages.json                           # Static fallback language list
│   ├── hooks/
│   │   ├── useCourseData.ts                         # Course detail, enrollment & lesson progress hook
│   │   ├── useCourses.ts                            # Courses catalog listing & filtering hook
│   │   ├── useQuiz.ts                               # Lesson quiz fetch & submission hook
│   │   ├── useVoice.ts                              # Web Speech TTS & live STT hook
│   │   └── useYouTubePlaylists.ts                   # YouTube playlist search, quiz & study pack hook
│   ├── lib/
│   │   ├── download.ts                              # Client file download helper
│   │   ├── speech.ts                                # Chunked TTS & speech utilities
│   │   └── utils.ts                                 # Tailwind class merge helper
│   ├── pages/
│   │   ├── About.tsx                                # About & accessibility mission page
│   │   ├── Admin.tsx                                # Admin console (users, tickets, settings)
│   │   ├── AIChat.tsx                               # AI Tutor chat interface
│   │   ├── Careers.tsx                              # Accessible career pathways page
│   │   ├── Community.tsx                            # Community forum & moderation UI
│   │   ├── CourseDetail.tsx                         # Course syllabus & enrollment page
│   │   ├── Courses.tsx                              # Course catalog & YouTube course search
│   │   ├── Dashboard.tsx                            # Learner dashboard & events
│   │   ├── Features.tsx                             # Platform features showcase
│   │   ├── Gamification.tsx                         # XP, badges, challenges, rewards & leaderboard
│   │   ├── Index.tsx                                # Landing page
│   │   ├── InstructorDashboard.tsx                  # Instructor course & student management
│   │   ├── LessonPlayer.tsx                         # Lesson player, transcript, 3D avatar & quiz
│   │   ├── Login.tsx                                # Email & Google OAuth login
│   │   ├── NotFound.tsx                             # 404 fallback page
│   │   ├── Profile.tsx                              # Learner profile & certificates
│   │   ├── Register.tsx                             # Account registration
│   │   ├── ResourcePage.tsx                         # Help, accessibility guides & contact form
│   │   └── Settings.tsx                             # Accessibility & account settings
│   ├── services/
│   │   ├── api.ts                                   # Centralized fetch() REST client
│   │   └── referenceAnswer.ts                       # Reference knowledge lookup helper
│   ├── types/
│   │   └── accessibility.ts                         # Accessibility TypeScript definitions
│   ├── App.tsx                                      # React Router & context providers
│   ├── index.css                                    # Global styles & accessibility CSS themes
│   └── main.tsx                                     # React DOM entry point
│
├── .gitignore                                       # Excludes node_modules, dist, .env & backend/.env
├── BeyonDextra_Project_Report.pdf                   # Formatted 8-page project report with screenshots
├── package.json                                     # Root scripts & frontend dependencies
├── tailwind.config.ts                               # Tailwind CSS theme configuration
├── vercel.json                                      # Vercel multi-service config (Vite SPA + Express backend)
└── vite.config.ts                                   # Vite configuration & embedded Express middleware
```

---

## iv. API Endpoints

All endpoints are prefixed with `/api`. Protected endpoints require `Authorization: Bearer <token>`.

### Health & Authentication (`/api/health`, `/api/auth`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health check | — |
| `POST` | `/api/auth/register` | Public | Register a new user and issue JWT | `{ name, email, password, role }` |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT | `{ email, password }` |
| `GET` | `/api/auth/me` | Bearer | Get authenticated user profile | Header: `Authorization` |
| `GET` | `/api/auth/google/status` | Public | Check Google OAuth 2.0 configuration status | — |
| `GET` | `/api/auth/google` | Public | Start Google OAuth 2.0 consent redirect | Query: `returnTo` |
| `GET` | `/api/auth/google/callback` | Public | Google OAuth callback; issues one-time code | Query: `code`, `state` |
| `POST` | `/api/auth/google/exchange` | Public | Exchange one-time OAuth code for app JWT | `{ code }` |

### Courses, Lessons, Quizzes & Study Packs (`/api/courses`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/courses/featured` | Public | List up to 6 featured published courses | — |
| `GET` | `/api/courses` | Bearer | List courses with filter, search, sort & pagination | Query: `category`, `level`, `search`, `sort`, `page`, `limit` |
| `POST` | `/api/courses` | Instructor / Admin | Create a new course | `{ title, description, category, level, modules, ... }` |
| `GET` | `/api/courses/:id` | Bearer | Get single course details & modules | Route: `:id` |
| `PUT` | `/api/courses/:id` | Instructor / Admin | Update course fields | Route: `:id`, Body: updated course fields |
| `DELETE` | `/api/courses/:id` | Instructor / Admin | Delete a course | Route: `:id` |
| `POST` | `/api/courses/:id/enroll` | Bearer | Enroll current user in a course | Route: `:id` |
| `POST` | `/api/courses/import-youtube` | Bearer | Import YouTube playlist/video as a course | `{ title, description, thumbnail, videos, category }` |
| `POST` | `/api/courses/upload-media` | Instructor / Admin | Upload base64 media asset to `/uploads` | `{ filename, mimeType, data }` |
| `GET` | `/api/courses/instructor/mine` | Instructor / Admin | List courses authored by current instructor | — |
| `GET` | `/api/courses/:id/manage` | Instructor / Admin | Fetch full editable course structure | Route: `:id` |
| `GET` | `/api/courses/:id/students` | Instructor / Admin | List enrolled learners & progress for a course | Route: `:id` |
| `GET` | `/api/courses/:courseId/progress` | Bearer | Get enrollment & lesson completion progress | Route: `:courseId` |
| `PATCH` | `/api/courses/:courseId/lessons/:lessonId/progress` | Bearer | Update lesson watch time & completion status | `{ watchTimeSeconds, completed }` |
| `PUT` | `/api/courses/:courseId/lessons/:lessonId/note` | Bearer | Save lesson note, bookmark, or reflection | `{ content, bookmarked, assignmentSubmission }` |
| `GET` | `/api/courses/:courseId/lessons/:lessonId/quiz` | Bearer | Fetch lesson quiz questions & attempt status | Route: `:courseId`, `:lessonId` |
| `POST` | `/api/courses/:courseId/lessons/:lessonId/quiz/submit` | Bearer | Submit quiz answers, grade & award XP | `{ selected_answers }` |
| `GET` | `/api/courses/:courseId/lessons/:lessonId/study-pack` | Bearer | Build downloadable Offline Study Pack & transcript | Route: `:courseId`, `:lessonId` |

### Community Forum (`/api/community`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/community/stats` | Public | Community counts & top contributors | — |
| `GET` | `/api/community` | Public | List threads with filtering, search & pagination | Query: `category`, `courseId`, `search`, `sort`, `page`, `limit` |
| `GET` | `/api/community/:id` | Public | Get single thread and replies | Route: `:id` |
| `POST` | `/api/community` | Bearer | Create a new discussion thread | `{ title, content, category, courseId }` |
| `PUT` | `/api/community/:id` | Author / Admin | Update discussion thread | Route: `:id`, Body: `{ title, content, category }` |
| `DELETE` | `/api/community/:id` | Author / Admin | Delete discussion thread | Route: `:id` |
| `POST` | `/api/community/:id/reply` | Bearer | Add a reply to a thread | `{ content }` |
| `POST` | `/api/community/:id/like` | Bearer | Toggle upvote/like on a thread | Route: `:id` |
| `POST` | `/api/community/:id/report` | Bearer | Report a thread for moderation | `{ reason }` |
| `PATCH` | `/api/community/:id/solve` | Bearer | Toggle thread solved status | Route: `:id` |
| `GET` | `/api/community/moderation/reported` | Admin / Instructor | List reported or hidden threads | — |
| `PATCH` | `/api/community/:id/moderate` | Admin / Instructor | Approve, hide, or remove a reported thread | `{ action }` |

### Users, Accessibility & Gamification (`/api/users`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/users/profile` | Bearer | Get profile, stats, and certificates | — |
| `PUT` | `/api/users/profile` | Bearer | Update profile, bio, career interests & privacy | `{ name, bio, avatar, careerInterests, skillLevel, leaderboardOptOut }` |
| `GET` | `/api/users/enrollments` | Bearer | List user's enrolled courses & progress | — |
| `GET` | `/api/users/dashboard-insights` | Bearer | Personalized recommendations & quiz history | — |
| `PATCH` | `/api/users/accessibility` | Bearer | Persist accessibility preferences to MongoDB | `{ highContrast, colorBlindMode, dyslexiaFont, largeText, ... }` |
| `GET` | `/api/users/leaderboard` | Public | Global XP leaderboard | Query: `limit` |
| `GET` | `/api/users/gamification` | Bearer | Badges, daily challenges & XP rewards catalog | — |
| `POST` | `/api/users/rewards/redeem` | Bearer | Redeem an XP reward item | `{ rewardId }` |

### AI Tutor Chat (`/api/chat`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/chat/conversations` | Bearer | List user's AI tutor conversations | — |
| `POST` | `/api/chat/conversations` | Bearer | Create a new AI tutor conversation | `{ title }` |
| `GET` | `/api/chat/conversations/:id` | Bearer | Get single conversation with message history | Route: `:id` |
| `DELETE` | `/api/chat/conversations/:id` | Bearer | Delete an AI tutor conversation | Route: `:id` |
| `POST` | `/api/chat/conversations/:id/messages` | Bearer | Send prompt and persist AI tutor response | `{ content }` |

### Platform & YouTube Utilities (`/api/platform`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/platform/stats` | Public | Live MongoDB platform counts | — |
| `GET` | `/api/platform/languages` | Public | Supported platform languages | — |
| `GET` | `/api/platform/testimonials` | Public | Published learner testimonials | — |
| `GET` | `/api/platform/content/:key` | Public | Dynamic site content entry by key | Route: `:key` |
| `GET` | `/api/platform/knowledge` | Public | Reference knowledge articles | Query: `search`, `category` |
| `GET` | `/api/platform/events` | Public | Upcoming workshops & accessibility events | — |
| `POST` | `/api/platform/events/:id/rsvp` | Bearer | Toggle user RSVP for an event | Route: `:id` |
| `GET` | `/api/platform/youtube/search` | Bearer | Search YouTube playlists/courses with durations | Query: `q`, `maxResults` |
| `GET` | `/api/platform/youtube/suggestions` | Public | Suggested YouTube search topics | — |
| `POST` | `/api/platform/youtube/quiz` | Bearer | Generate quiz from YouTube video/chapter | `{ videoId, videoTitle, chapterTitle, startSeconds, endSeconds }` |
| `POST` | `/api/platform/youtube/study-pack` | Bearer | Generate YouTube Offline Study Pack & transcript | `{ videoId, videoTitle, playlistTitle, chapterTitle }` |
| `POST` | `/api/platform/youtube/progress` | Bearer | Award XP for YouTube learning progress | `{ videoId, title, completed }` |
| `POST` | `/api/platform/contact` | Public | Submit support / accommodation ticket | `{ name, email, subject, message }` |

### Admin Management (`/api/admin`)
| Method | Endpoint | Auth | Description | Parameters / Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/admin/overview` | Admin | Platform metrics & admin analytics | — |
| `GET` | `/api/admin/users` | Admin | List all users | Query: `search`, `role`, `page`, `limit` |
| `POST` | `/api/admin/users` | Admin | Create user account with assigned role | `{ name, email, password, role }` |
| `PUT` | `/api/admin/users/:id` | Admin | Update user role or status | Route: `:id`, Body: `{ role, isActive, ... }` |
| `DELETE` | `/api/admin/users/:id` | Admin | Delete user account | Route: `:id` |
| `GET` | `/api/admin/tickets` | Admin | List support/accommodation tickets | — |
| `PATCH` | `/api/admin/tickets/:id` | Admin | Update support ticket status | Route: `:id`, Body: `{ status }` |
| `GET` | `/api/admin/settings` | Admin | Fetch platform settings | — |
| `PUT` | `/api/admin/settings` | Admin | Update platform settings | Settings fields |

---

## v. Environment-Variable Requirements

Store backend secrets and database credentials in `backend/.env` (template provided in `backend/.env.example`; excluded from Git via `.gitignore`).

### Backend Environment Variables (`backend/.env`)

| Variable | Required | Default / Example | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | Yes | `5000` | Port for standalone Express server (`npm run server`) |
| `NODE_ENV` | Yes | `development` | Application runtime mode (`development` or `production`) |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/beyondextra` | Local MongoDB or MongoDB Atlas connection URI |
| `JWT_SECRET` | Yes | `beyondextra_super_secure_jwt_secret_key_2026` | Secret key used to sign/verify JWTs and OAuth state |
| `JWT_EXPIRES_IN` | No | `30d` | JWT token expiration lifetime |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Allowed CORS origin(s) and Google OAuth redirect base URL |
| `GOOGLE_CLIENT_ID` | Optional | — | Google Cloud OAuth 2.0 Web Client ID for Google sign-in |
| `GOOGLE_CLIENT_SECRET` | Optional | — | Google Cloud OAuth 2.0 Client Secret |
| `GOOGLE_CALLBACK_URL` | Optional | `http://localhost:5173/api/auth/google/callback` | Authorized OAuth redirect URI configured in Google Cloud Console |
| `GEMINI_API_KEY` | Optional | — | Optional Google Gemini API key |
| `GROQ_API_KEY` | Optional | — | Optional Groq API key for AI Tutor / quiz generation |
| `OPENAI_API_KEY` | Optional | — | Optional OpenAI API key for AI Tutor / quiz generation |
| `OLLAMA_MODEL` | Optional | — | Optional local Ollama model name for offline AI tutoring |
| `OLLAMA_URL` | Optional | `http://127.0.0.1:11434` | Local Ollama server URL |
| `YOUTUBE_API_KEY` | Optional | — | Optional YouTube Data API v3 key (built-in fetcher works without it) |

### Frontend Environment Variables (`.env` — Optional for Split Deployment)

| Variable | Required | Default / Example | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | Optional | `/api` (dev) or `https://api.example.com/api` | Override API base URL when frontend and backend are hosted on separate domains |

---

## vi. Deployment Details

- **Live Deployed URL**: [https://beyondextra.vercel.app/](https://beyondextra.vercel.app/)
- **Hosting Platform**: **Vercel** (Multi-Service configuration in [vercel.json](vercel.json))
  - **Frontend Service (`app`)**: Builds the Vite + React 18 TypeScript SPA (`npm run build` → `dist/`) and applies an SPA fallback rewrite (`"/((?!api/|static/|assets/|.*\\..*).*)"` → `"/index.html"`) for client-side React Router routes.
  - **Backend Service (`backend`)**: Runs Express (`backend/app.js`) serverless on Vercel, routing `/api/*` and `/static/*` on the same origin (`https://beyondextra.vercel.app/api/*`).
- **Database**: **MongoDB Atlas** cloud cluster connected via `MONGODB_URI` in Vercel Environment Variables.
- **Google OAuth 2.0 (Production)**:
  - **Authorized JavaScript Origin**: `https://beyondextra.vercel.app`
  - **Authorized Redirect URI**: `https://beyondextra.vercel.app/api/auth/google/callback`
  - **CORS & Trust Proxy**: Configured in `backend/app.js` via `app.set('trust proxy', 1)`, `CLIENT_URL`, and `VERCEL_URL`.
