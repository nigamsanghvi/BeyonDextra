# 🌟 BeyonDextra - Inclusive Digital Learning Platform

> **IT645 - Course Project**  
> **Tech Stack**: **MERN Stack** (MongoDB, Express.js, React.js, Node.js) with Tailwind CSS, Three.js & TypeScript

---

## 📌 1. Project Description & Features

### 🎯 Problem Statement
> **A Digital Learning Platform Empowering Individuals with Disabilities to Access Inclusive Education**

Many individuals with physical, sensory, or cognitive disabilities face significant barriers when accessing quality education and skill development opportunities. Traditional e-learning platforms often lack adaptive UI controls, sign-language aids, screen-reader ergonomics, offline transcripts, and hands-free navigation.

### 💡 Solution
**BeyonDextra** is an accessible, human-centric e-learning platform built on Universal Design principles and WCAG 2.2 guidelines. It pairs structured and YouTube-powered courses with adaptive reading/contrast tools, hands-free voice study & quizzes, a 3D ASL fingerspelling avatar, offline study packs, gamification, and a moderated peer community.

### ✨ Key Features
- **Assistive Vision & Reading**: High-Contrast Mode, Colorblind-Friendly Mode, OpenDyslexic Typography, Adjustable Text Sizing, and Increased Letter/Line Spacing persisted to MongoDB.
- **Audio & Speech Tools (TTS & STT)**: Chunked Web Speech API Text-to-Speech (prevents long-text cutoffs and strips Markdown syntax) plus live interim Speech-to-Text for voice navigation, course search, and AI tutoring.
- **Hands-Free Voice-Only Quiz & Audio Study Mode**: Reads lesson summaries and quiz options aloud, listens for `"Option A/B/C"`, `"Repeat"`, `"Explain why"`, or `"Next chapter"`, grades via REST API, and speaks results and explanations hands-free.
- **3D Sign Language Fingerspelling Avatar & ISL Support**: Three.js (`@react-three/fiber`) Picture-in-Picture 3D ASL hand avatar (`A–Z`, `0–9`) synced to lesson timestamps and extracted technical terms, plus Indian Sign Language (ISL) topic explanations and native interpreter video PiP support.
- **Chapter-Wise YouTube Courses & Content-Aware Quizzes**: Fetches exact YouTube video/course durations, expands multi-chapter videos into chapter-wise lessons (`&t=...s&end=...`), and generates multi-question quizzes directly from video transcripts, chapters, and descriptions.
- **Offline Study Pack & Caption Transcript Downloads**: Exports accessible `.html` and `.txt` Offline Study Packs (lesson notes, timestamped YouTube caption transcripts, chapter jump links, study guides, and practice quiz answer keys).
- **Authentication & Google OAuth 2.0**: Stateless JWT + `bcryptjs` authentication alongside Google OAuth 2.0 consent flow and role-based access control (`learner`, `instructor`, `admin`).
- **Gamification, Real Scoreboards & AI Tutor**: XP rewards, levels, streaks, progress badges, daily challenges, an XP Rewards Shop, live MongoDB contributor scoreboards, and an AI tutor backed by MongoDB conversation history.
- **Community Forum & Moderation**: Thread CRUD across categories, search/filtering/sorting/pagination, replies, upvotes, solved markers, and instructor/admin moderation.

---

## 👥 2. Team Member Module Division (For Viva & Presentation)

Per IT645 course guidelines, each team member owns **frontend + backend + database + testing** for one major functional module:

| Member | Module | Frontend Components | Backend Controllers, Routes & Models | Testing & Verification |
| :--- | :--- | :--- | :--- | :--- |
| **Manav** | **Module 1: Auth, Google OAuth & Learner Profile** | `Login.tsx`, `Register.tsx`, `GoogleAuthButton.tsx`, `Profile.tsx`, `Dashboard.tsx`, `AuthContext.tsx` | `authRoutes.js`, `authController.js`, `userController.js` (profile/enrollments), `User.js`, `authMiddleware.js`, `roleMiddleware.js` | JWT auth, `bcryptjs` hashing, Google OAuth 2.0 exchange, RBAC, `200`/`201`/`400`/`401`/`403` tests |
| **Nigam** | **Module 2: Courses, YouTube Chapters & Study Packs** | `Courses.tsx`, `CourseDetail.tsx`, `LessonPlayer.tsx`, `VideoPlayer.tsx`, `useCourses.ts`, `useCourseData.ts`, `useYouTubePlaylists.ts` | `courseRoutes.js`, `courseController.js`, `Course.js`, `Playlist.js`, `youtubeFetcher.js`, `studyPackBuilder.js`, `starterCatalog.js` | Course CRUD (`GET`/`POST`/`PUT`/`DELETE`), query filtering/pagination, YouTube durations/chapters, `.html`/`.txt` study packs |
| **Diya** | **Module 3: Accessibility Engine, 3D Sign Avatar, Voice Quiz & Progress** | `AccessibilityPanel.tsx`, `AccessibilityContext.tsx`, `SignLanguageAvatar3D.tsx`, `IslExplanation.tsx`, `QuizPlayer.tsx`, `VoiceStudyMode.tsx`, `speech.ts`, `useVoice.ts`, `useQuiz.ts` | `lessonController.js`, `userController.js` (`updateAccessibility`), `courseController.js` (quizzes), `Enrollment.js`, `Language.js`, `youtubeQuizGenerator.js`, `lessonConcepts.js` | `PATCH` progress & accessibility persistence, chunked TTS/STT, 3D ASL PiP, Voice Quiz, content-aware quizzes |
| **Jagrat** | **Module 4: Community, Gamification, AI Tutor & Admin** | `Community.tsx`, `Gamification.tsx`, `AIChat.tsx`, `VoiceControls.tsx`, `Admin.tsx`, `HeroSection.tsx` | `communityRoutes.js`, `communityController.js`, `chatRoutes.js`, `chatController.js`, `adminRoutes.js`, `adminController.js`, `CommunityThread.js`, `ChatConversation.js`, `GamificationCatalog.js`, `loggerMiddleware.js`, `errorMiddleware.js` | Community CRUD & moderation, live MongoDB contributor scoreboards, XP/badges/rewards, custom middleware chaining |

---

## 🛠️ 3. Technology Stack

- **Frontend**:
  - React 18 (Functional Components & Hooks: `useState`, `useEffect`, `useRef`, `useContext`, `useMemo`, `useCallback`)
  - TypeScript & Vite 5 (with embedded Express API middleware in development)
  - React Router v7 for client-side routing
  - Tailwind CSS + CSS Variables for WCAG 2.2 AA/AAA high-contrast & dyslexia themes
  - Three.js (`three`, `@react-three/fiber`, `@react-three/drei`), Lucide React Icons & Framer Motion
  - Web Speech API (TTS/STT), YouTube IFrame Player API, Picture-in-Picture API, and Google OAuth 2.0
- **Backend**:
  - Node.js & Express.js (RESTful architecture, ES6+ modules)
  - MongoDB & Mongoose ODM (14 schemas, validations, text indexing)
  - JSON Web Tokens (JWT) & `bcryptjs` password hashing
  - Built-in `express.json()`, `express.urlencoded()`, `express.static()`, and `cors()` middleware
  - Custom request logger (`requestLogger`) & centralized error handling (`notFound`, `errorHandler`)
- **Testing**:
  - Postman Collection (`backend/tests/BeyonDextra_API_Postman_Collection.json`)
  - Automated CLI test suite (`node backend/tests/testApi.js`)

---

## 📁 4. Project Structure

```text
BeyonDextra/
├── backend/
│   ├── config/
│   │   └── db.js                                    # MongoDB Mongoose connection & starter catalog init
│   ├── controllers/
│   │   ├── adminController.js                       # Admin overview, users, tickets & settings
│   │   ├── authController.js                        # Register, login, JWT & Google OAuth 2.0
│   │   ├── chatController.js                        # AI tutor conversations & messages
│   │   ├── communityController.js                   # Thread CRUD, replies, likes, moderation & stats
│   │   ├── courseController.js                      # Course CRUD, quizzes, YouTube import & study packs
│   │   ├── lessonController.js                      # PATCH lesson progress, notes & watch-time
│   │   ├── platformController.js                    # Stats, languages, events, YouTube search/quiz/pack
│   │   └── userController.js                        # Profile, accessibility, gamification & leaderboard
│   ├── middleware/
│   │   ├── authMiddleware.js                        # JWT protection middleware (protect)
│   │   ├── roleMiddleware.js                        # RBAC middleware (authorize)
│   │   ├── loggerMiddleware.js                      # Custom request logger (middleware chaining)
│   │   └── errorMiddleware.js                       # 404 & centralized error handler
│   ├── models/
│   │   ├── ChatConversation.js                      # AI chat threads
│   │   ├── CommunityThread.js                       # Community threads, replies & reports
│   │   ├── Course.js                                # Courses, modules, lessons, resources & quizzes
│   │   ├── Enrollment.js                            # User enrollments, progress, notes & quiz attempts
│   │   ├── Event.js                                 # Workshops & RSVPs
│   │   ├── GamificationCatalog.js                   # BadgeDefinition & RewardItem schemas
│   │   ├── KnowledgeArticle.js                      # Reference knowledge base articles
│   │   ├── Language.js                              # Supported UI languages
│   │   ├── PlatformSettings.js                      # Platform-wide configuration
│   │   ├── Playlist.js                              # Cached YouTube playlists, durations & chapters
│   │   ├── SiteContent.js                           # Dynamic site copy
│   │   ├── SupportTicket.js                         # Contact & accommodation requests
│   │   ├── Testimonial.js                           # Learner testimonials
│   │   └── User.js                                  # Users, Google OAuth ID, XP, badges & accessibility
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
│   │   ├── catalogSeedData.js                       # Seed data for languages, badges, rewards, etc.
│   │   ├── seedData.js                              # Full database seeder script
│   │   ├── snapshot.json                            # Team database snapshot
│   │   └── starterCatalog.js                        # Starter verified courses catalog
│   ├── tests/
│   │   ├── BeyonDextra_API_Postman_Collection.json  # Postman test collection
│   │   └── testApi.js                               # Automated CLI API test suite
│   ├── utils/
│   │   ├── aiTutorFormatter.js                      # Structured AI tutor response formatter
│   │   ├── gamificationHelper.js                    # XP, levels, streaks & badge unlocking
│   │   ├── lessonConcepts.js                        # Lesson concept extraction helpers
│   │   ├── studyPackBuilder.js                      # Offline Study Pack (.html/.txt) generator
│   │   ├── youtubeFetcher.js                        # Live YouTube durations, chapters & captions
│   │   └── youtubeQuizGenerator.js                  # Content-aware YouTube quiz generator
│   ├── public/                                      # Static assets served via express.static('/static')
│   ├── .env.example                                 # Backend environment-variable template
│   ├── app.js                                       # Express app setup & middleware stack
│   ├── package.json                                 # Backend dependencies
│   └── server.js                                    # Standalone Express server entry point
│
├── src/
│   ├── components/
│   │   ├── 3d/                                      # Three.js HeroScene
│   │   ├── accessibility/                           # AccessibilityToggle, AccessibilityPanel & SpeechDictationBar
│   │   ├── auth/                                    # GoogleAuthButton
│   │   ├── brand/                                   # Brand Logo
│   │   ├── chat/                                    # VoiceControls & MarkdownMessage
│   │   ├── landing/                                 # HeroSection, FeaturesSection, CoursesSection, etc.
│   │   ├── language/                                # LanguageSelector
│   │   ├── layout/                                  # Header (with voice navigation), Footer, Layout
│   │   ├── quiz/                                    # QuizPlayer & VoiceStudyMode (Hands-Free Voice)
│   │   ├── video/                                   # VideoPlayer, SignLanguageAvatar3D & IslExplanation
│   │   └── ui/                                      # Accessible Radix/shadcn UI primitives
│   ├── contexts/
│   │   ├── AccessibilityContext.tsx                 # Global accessibility settings & TTS
│   │   ├── AuthContext.tsx                          # JWT & Google OAuth session state
│   │   └── LanguageContext.tsx                      # Multi-language UI translations
│   ├── hooks/
│   │   ├── useCourseData.ts                         # Course detail, enrollment & lesson progress hook
│   │   ├── useCourses.ts                            # Courses catalog listing hook
│   │   ├── useQuiz.ts                               # Quiz fetching, answering & grading hook
│   │   ├── useVoice.ts                              # Web Speech TTS & live interim STT hook
│   │   └── useYouTubePlaylists.ts                   # YouTube playlist search & quiz generation hook
│   ├── lib/
│   │   ├── download.ts                              # Client file download helper
│   │   ├── speech.ts                                # Chunked TTS & BCP-47 locale speech helper
│   │   └── utils.ts                                 # Tailwind merge utilities
│   ├── pages/
│   │   ├── Index.tsx                                # Landing Page
│   │   ├── Courses.tsx                              # Courses catalog, YouTube playlists & Study Packs
│   │   ├── CourseDetail.tsx                         # Course overview, modules & enrollment
│   │   ├── LessonPlayer.tsx                         # Video/3D Avatar, transcript, study pack, quiz & voice mode
│   │   ├── Community.tsx                            # Discussion forum, replies & top contributors
│   │   ├── Gamification.tsx                         # XP, badges, daily challenges, rewards & leaderboard
│   │   ├── AIChat.tsx                               # AI Tutor with voice input/output
│   │   ├── Dashboard.tsx                            # Learner dashboard & upcoming events
│   │   ├── Profile.tsx                              # Learner profile, settings & certificates
│   │   ├── Admin.tsx                                # Admin management console
│   │   ├── Careers.tsx                              # Career pathways & job readiness
│   │   ├── InstructorDashboard.tsx                  # Instructor course authoring & student insights
│   │   ├── Login.tsx                                # Email & Google OAuth login
│   │   └── Register.tsx                             # Account & Google registration
│   ├── services/
│   │   ├── api.ts                                   # Centralized fetch() REST client
│   │   └── referenceAnswer.ts                       # Guest reference search helper
│   ├── types/                                       # TypeScript interfaces
│   ├── App.tsx                                      # Routes & providers
│   ├── index.css                                    # Design tokens & WCAG accessibility styles
│   └── main.tsx                                     # React root entry
│
├── .gitignore                                       # Ignores node_modules, dist, .env, backend/.env
├── package.json                                     # Root scripts & frontend dependencies
├── tailwind.config.ts                               # Tailwind configuration
└── vite.config.ts                                   # Vite config + embedded Express API middleware
```

---

## 🚀 5. Installation & Execution Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MongoDB](https://www.mongodb.com/) (Local Community Server on port `27017` or a MongoDB Atlas URI)

### Step 1: Install Dependencies
```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### Step 2: Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and update the values for your environment (see **Section 6** for all variables):
```bash
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
```

### Step 3: Seed or Sync the Database
On first startup against an empty database, the API automatically initializes the starter catalog. To seed **all** demo users, courses, community threads, badges, rewards, events, and site content (note: seeding clears existing data):
```bash
npm run seed
```
> **Default Demo Logins**:
> - **Learner**: `learner@beyondextra.com` / `password123`
> - **Instructor**: `instructor@beyondextra.com` / `password123`
> - **Admin**: `admin@beyondextra.com` / `password123`

To export or share an existing MongoDB snapshot with teammates:
```bash
npm run db:export   # Exports all collections to backend/seed/snapshot.json
npm run db:import   # Imports backend/seed/snapshot.json into MONGODB_URI
```

### Step 4: Run the Application
**Option A — Unified Dev Server (Recommended for local dev)**:
```bash
npm run dev
# Starts Vite frontend + embedded Express API together on http://localhost:5173
```

**Option B — Separate Backend & Frontend Terminals**:
```bash
# Terminal 1 (Backend API on port 5000)
npm run server

# Terminal 2 (Frontend Vite dev server on port 5173)
npm run client
```

---

## 🔐 6. Environment-Variable Requirements

All sensitive keys and database URIs live in `backend/.env` (which is excluded from version control via `.gitignore`). Refer to [backend/.env.example](backend/.env.example).

### Backend (`backend/.env`)

| Variable | Required | Default / Example | Purpose |
| :--- | :---: | :--- | :--- |
| `PORT` | Yes | `5000` | Port for standalone Express server (`npm run server`) |
| `NODE_ENV` | Yes | `development` | Environment mode (`development` or `production`) |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/beyondextra` | Local MongoDB or MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | `beyondextra_super_secure_jwt_secret_key_2026` | Secret key used to sign/verify JWTs and OAuth state |
| `JWT_EXPIRES_IN` | No | `30d` | JWT expiration lifetime |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Allowed CORS origin(s) and Google OAuth redirect origin |
| `GOOGLE_CLIENT_ID` | Optional | `*.apps.googleusercontent.com` | Google Cloud OAuth 2.0 Web Client ID for "Continue with Google" |
| `GOOGLE_CLIENT_SECRET` | Optional | `GOCSPX-...` | Google Cloud OAuth 2.0 Client Secret |
| `GOOGLE_CALLBACK_URL` | Optional | `http://localhost:5173/api/auth/google/callback` | Authorized redirect URI configured in Google Cloud Console |
| `GROQ_API_KEY` | Optional | — | Enables Groq LLM responses in AI Tutor & quiz generation |
| `OPENAI_API_KEY` | Optional | — | Enables OpenAI responses in AI Tutor & quiz generation |
| `GEMINI_API_KEY` | Optional | — | Optional Gemini API key |
| `OLLAMA_MODEL` | Optional | — | Local Ollama model name for offline AI tutoring |
| `OLLAMA_URL` | Optional | `http://127.0.0.1:11434` | Local Ollama server endpoint |
| `YOUTUBE_API_KEY` | Optional | — | Official YouTube Data API v3 key (optional; live fetcher works without it) |

### Frontend (Optional Production Build Env)

| Variable | Required | Default / Example | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | Production only | `/api` (dev) or `https://api.example.com/api` | Base URL for frontend `fetch()` requests when frontend & backend are deployed separately |

---

## 📡 7. RESTful API Endpoints Specification

All 5 HTTP methods (**GET, POST, PUT, DELETE, PATCH**) are implemented across modular Express routes:

### Health & Auth (`/api/health`, `/api/auth`)
| Method | Endpoint | Description | Auth | Parameters / Body | Status Codes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/health` | Server healthcheck & DB readiness | No | None | `200`, `503` |
| **POST** | `/api/auth/register` | Register new user account | No | `{ name, email, password, role }` | `201`, `400` |
| **POST** | `/api/auth/login` | Authenticate user & return JWT | No | `{ email, password }` | `200`, `400`, `401`, `403` |
| **GET** | `/api/auth/me` | Fetch logged-in user profile | **Bearer** | Header: `Authorization` | `200`, `401`, `404` |
| **GET** | `/api/auth/google/status` | Check Google OAuth readiness & callback URL | No | None | `200` |
| **GET** | `/api/auth/google` | Redirect to Google OAuth 2.0 consent screen | No | Query: `returnTo` | `302` |
| **GET** | `/api/auth/google/callback` | Handle Google callback & issue one-time code | No | Query: `code`, `state` | `302` |
| **POST** | `/api/auth/google/exchange` | Exchange one-time OAuth code for app JWT | No | `{ code }` | `200`, `400`, `401`, `403` |

### Courses, Lessons, Quizzes & Study Packs (`/api/courses`)
| Method | Endpoint | Description | Auth | Parameters / Body | Status Codes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/courses/featured` | Featured published courses for home page | No | None | `200` |
| **GET** | `/api/courses` | List courses with filtering, search & pagination | **Bearer** | Query: `category`, `level`, `search`, `sort`, `page`, `limit` | `200`, `401` |
| **GET** | `/api/courses/:id` | Get single course with modules & lessons | **Bearer** | Route: `:id` | `200`, `404` |
| **POST** | `/api/courses` | Create a new course | **Instructor/Admin** | `{ title, description, category, level, modules }` | `201`, `400`, `403` |
| **PUT** | `/api/courses/:id` | Update course details | **Instructor/Admin** | Route: `:id`, Body: updated fields | `200`, `403`, `404` |
| **DELETE** | `/api/courses/:id` | Delete a course | **Admin** | Route: `:id` | `200`, `403`, `404` |
| **POST** | `/api/courses/:id/enroll` | Enroll learner in a course | **Bearer** | Route: `:id` | `200`, `404` |
| **POST** | `/api/courses/import-youtube` | Import playlist as chapter-wise MongoDB course | **Bearer** | `{ title, description, thumbnail, videos, category }` | `200`, `201`, `400` |
| **GET** | `/api/courses/:courseId/progress` | Get enrollment & lesson progress | **Bearer** | Route: `:courseId` | `200`, `401` |
| **PATCH** | `/api/courses/:courseId/lessons/:lessonId/progress` | Update watch time & lesson completion | **Bearer** | `{ watchTimeSeconds, completed }` | `200`, `400`, `401`, `404` |
| **PUT** | `/api/courses/:courseId/lessons/:lessonId/note` | Save lesson note, bookmark or reflection | **Bearer** | `{ content, bookmarked, assignmentSubmission }` | `200`, `404` |
| **GET** | `/api/courses/:courseId/lessons/:lessonId/quiz` | Fetch lesson quiz & attempt status | **Bearer** | Route: `:courseId`, `:lessonId` | `200`, `404` |
| **POST** | `/api/courses/:courseId/lessons/:lessonId/quiz/submit` | Grade quiz & award XP | **Bearer** | `{ selected_answers }` | `200`, `400`, `404` |
| **GET** | `/api/courses/:courseId/lessons/:lessonId/study-pack` | Build Offline Study Pack (`.html`/`.txt`) + transcript | **Bearer** | Route: `:courseId`, `:lessonId` | `200`, `404` |
| **GET** | `/api/courses/instructor/mine` | Instructor's authored courses | **Instructor/Admin** | None | `200`, `403` |
| **POST** | `/api/courses/upload-media` | Upload course media assets | **Instructor/Admin** | Media payload | `200`, `400`, `403` |

### Community Forum (`/api/community`)
| Method | Endpoint | Description | Auth | Parameters / Body | Status Codes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/community/stats` | Real community member, thread & contributor stats | No | None | `200` |
| **GET** | `/api/community` | List threads with filtering, search & pagination | No | Query: `category`, `courseId`, `search`, `sort`, `page`, `limit` | `200` |
| **GET** | `/api/community/:id` | Get single thread & replies | No | Route: `:id` | `200`, `404` |
| **POST** | `/api/community` | Create a new discussion thread | **Bearer** | `{ title, content, category, courseId }` | `201`, `400`, `401` |
| **POST** | `/api/community/:id/reply` | Reply to a thread | **Bearer** | `{ content }` | `201`, `400`, `401`, `404` |
| **POST** | `/api/community/:id/like` | Toggle upvote on a thread | **Bearer** | Route: `:id` | `200`, `404` |
| **PATCH** | `/api/community/:id/solve` | Mark thread as solved/unsolved | **Bearer** | Route: `:id` | `200`, `403`, `404` |
| **POST** | `/api/community/:id/report` | Report thread content | **Bearer** | `{ reason }` | `200`, `400`, `404` |
| **GET** | `/api/community/moderation/reported` | List reported/hidden threads | **Admin/Instructor** | None | `200`, `403` |
| **PATCH** | `/api/community/:id/moderate` | Moderate reported thread | **Admin/Instructor** | `{ action }` | `200`, `403`, `404` |
| **PUT** | `/api/community/:id` | Edit discussion thread | **Author/Admin** | Updated fields | `200`, `403`, `404` |
| **DELETE** | `/api/community/:id` | Delete discussion thread | **Author/Admin** | Route: `:id` | `200`, `403`, `404` |

### Users, Accessibility, Gamification, Chat, Platform & Admin
| Method | Endpoint | Description | Auth | Parameters / Body | Status Codes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/users/profile` | Get learner profile, stats & certificates | **Bearer** | None | `200`, `401` |
| **PUT** | `/api/users/profile` | Update profile, bio, avatar & privacy | **Bearer** | `{ name, bio, avatar, careerInterests, skillLevel, leaderboardOptOut }` | `200`, `401` |
| **GET** | `/api/users/enrollments` | List user's active course enrollments | **Bearer** | None | `200`, `401` |
| **GET** | `/api/users/dashboard-insights` | Personalized recommendations & quiz history | **Bearer** | None | `200`, `401` |
| **PATCH** | `/api/users/accessibility` | Persist accessibility preferences | **Bearer** | `{ highContrast, colorBlindMode, dyslexiaFont, largeText, textToSpeech, speechToText, ... }` | `200`, `401` |
| **GET** | `/api/users/leaderboard` | Global XP leaderboard | No | Query: `limit` | `200` |
| **GET** | `/api/users/gamification` | Badges, daily challenges & rewards shop | **Bearer** | None | `200`, `401` |
| **POST** | `/api/users/rewards/redeem` | Redeem an XP reward | **Bearer** | `{ rewardId }` | `200`, `400`, `404` |
| **GET/POST** | `/api/chat/conversations` | List or create AI tutor conversations | **Bearer** | `{ title }` | `200`, `201` |
| **POST** | `/api/chat/conversations/:id/messages` | Send message to AI tutor | **Bearer** | `{ content }` | `200`, `404` |
| **GET** | `/api/platform/stats` | Live MongoDB platform counts | No | None | `200` |
| **GET** | `/api/platform/youtube/search` | Search YouTube courses with exact durations | **Bearer** | Query: `q`, `maxResults` | `200` |
| **POST** | `/api/platform/youtube/quiz` | Generate multi-question video/chapter quiz | **Bearer** | `{ videoId, videoTitle, chapterTitle, startSeconds, endSeconds }` | `200` |
| **POST** | `/api/platform/youtube/study-pack` | Build YouTube Offline Study Pack & transcript | **Bearer** | `{ videoId, videoTitle, playlistTitle, chapterTitle }` | `200`, `400` |
| **POST** | `/api/platform/contact` | Submit accommodation / support request | No | `{ name, email, subject, message }` | `201`, `400` |
| **GET/PUT/PATCH** | `/api/admin/*` | Admin overview, users, tickets & settings | **Admin** | Admin payloads | `200`, `403`, `404` |

---

## 🧪 8. Testing & Verification

### Option A: Automated CLI Test Suite
With the server running on port `5000` (or pass `BASE_URL=http://localhost:5173/api` when using `npm run dev`):
```bash
npm run test:api
```
This tests healthcheck, invalid registration (`400`), login + JWT issuance (`200`), invalid login (`401`), protected routes with/without Bearer token (`200`/`401`), filtered & paginated `GET /courses`, `GET /community`, `PATCH /users/accessibility`, and `GET /users/leaderboard`.

### Option B: Postman Collection
1. Open **Postman**.
2. Click **Import** and choose [BeyonDextra_API_Postman_Collection.json](backend/tests/BeyonDextra_API_Postman_Collection.json).
3. Set `{{baseUrl}}` to `http://localhost:5000/api` (when running `npm run server`) or `http://localhost:5173/api` (when running `npm run dev`).
4. Run the collection to execute successful (`200`, `201`) and error (`400`, `401`, `403`, `404`) requests across all HTTP methods.

---

## 🌐 9. Deployment & Production Notes

- **Frontend**: Deploy on Vercel or Netlify (`npm run build` → `dist/`). Set `VITE_API_URL` to your deployed backend HTTPS URL ending in `/api`.
- **Backend**: Deploy `backend/` on Render, Railway, or AWS EC2 (`npm start`). Set `CLIENT_URL` and `GOOGLE_CALLBACK_URL` to your production domains.
- **Database**: MongoDB Atlas cloud cluster (`MONGODB_URI` in `backend/.env`).
- **Voice & Media**: YouTube embeds, caption transcripts, and Google OAuth require network access; browser Speech Recognition (`SpeechRecognition`) requires Chrome/Edge on `localhost` or `HTTPS` with microphone permission.
