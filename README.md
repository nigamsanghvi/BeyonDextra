# 🌟 BeyonDextra - Inclusive Digital Learning Platform

> **IT645 - Course Project**  
> **Tech Stack**: **MERN Stack** (MongoDB, Express.js, React.js, Node.js) with Tailwind CSS & TypeScript

---

## 📌 1. Project Overview & Problem Statement

### 🎯 Problem Statement
> **A Digital Learning Platform Empowering Individuals with Disabilities to Access Inclusive Education**

Many individuals with physical, sensory, or cognitive disabilities face significant barriers to accessing quality education and skill development opportunities. Traditional learning environments often lack accessibility features, adaptive tools, and personalized learning paths that cater to their unique needs.

### 💡 Motive & Solution
**BeyonDextra** is an accessible, human-centric e-learning platform built upon Universal Design principles and WCAG 2.2 guidelines. It enables individuals with disabilities to learn independently, build technical & design skills, and advance career opportunities.

### ✨ Key Features
- **Assistive Vision & Reading**: High-Contrast Mode, Colorblind-Friendly Mode, OpenDyslexic Typography, Adjustable Text Sizing (120%+), and Increased Letter/Line Spacing.
- **Audio & Speech Tools**: Native Web Speech API Text-to-Speech (TTS), plus speech recognition (STT) for accessible voice commands and AI tutoring.
- **Sign Language Support**: Lessons with an instructor-supplied interpreter video URL support a synchronized overlay and picture-in-picture in compatible browsers. The seed catalog does not include interpreter recordings.
- **Cognitive & Motor Friendly**: Keyboard focus highlighting, reduced-motion preferences, clean step-by-step navigation, and distraction-free layouts.
- **Interactive Lessons & Assessments**: Video playback with speed control, transcript reader, and knowledge-check quizzes.
- **Gamification & Engagement**: XP rewards, levels, streaks, badges (*"First Steps"*, *"Quick Learner"*, *"Streak Master"*), and a community leaderboard.
- **Community Forum**: Peer-to-peer discussion threads across categories (*Accessibility*, *Technical Help*, *Study Groups*, *Career Advice*), search, and reply threads.

---

## 👥 2. Team Member Module Division (For Viva & Presentation)

Per course guidelines, the functional modules are structured across frontend, backend, and testing so each member has full-stack ownership:

| Module | Team Member Role | Frontend Components | Backend Controller & Model | Testing & Verification |
| :--- | :--- | :--- | :--- | :--- |
| **Module 1: Authentication & User Profile** | Member 1 | `Login.tsx`, `Register.tsx`, `Profile.tsx`, `AuthContext.tsx` | `authController.js`, `userController.js`, `User.js` | JWT auth, bcrypt hashing, 401/403 status codes, input validation |
| **Module 2: Courses & Lesson Player** | Member 2 | `Courses.tsx`, `CourseDetail.tsx`, `LessonPlayer.tsx`, `VideoPlayer.tsx` | `courseController.js`, `Course.js` | GET/POST/PUT/DELETE courses, search & category query filtering, pagination |
| **Module 3: Accessibility Engine & Progress** | Member 3 | `AccessibilityPanel.tsx`, `AccessibilityContext.tsx`, `index.css` | `lessonController.js`, `Enrollment.js`, `userController.js` | PATCH lesson progress, watch time update, accessibility preference persistence |
| **Module 4: Community & Gamification** | Member 4 | `Community.tsx`, `Gamification.tsx`, `AIChat.tsx`, `VoiceControls.tsx` | `communityController.js`, `CommunityThread.js` | GET/POST/PUT/DELETE threads, reply threading, XP gamification, leaderboard |

---

## 🛠️ 3. Technology Stack

- **Frontend**:
  - React 18 (Functional Components & Hooks: `useState`, `useEffect`, `useRef`, `useContext`)
  - React Router v7 for client-side routing
  - Tailwind CSS + CSS Variables for WCAG 2.2 AA/AAA high-contrast themes
  - Lucide React Icons & Framer Motion
  - Web Speech API & YouTube Web API (Third-Party Web APIs)
- **Backend**:
  - Node.js & Express.js (RESTful architecture, ES6+ modules)
  - MongoDB & Mongoose (ODM, schemas, validations, indexing)
  - JSON Web Tokens (JWT) for stateless authentication
  - Bcrypt.js for secure password hashing
  - Built-in `express.json()` and `express.static()` middleware
  - Custom logging & centralized error handling middleware
- **Testing**:
  - Postman Test Collection (`backend/tests/BeyonDextra_API_Postman_Collection.json`)
  - Automated CLI test suite (`node backend/tests/testApi.js`)

---

## 📁 4. Project Structure

```text
BeyonDextra/
├── backend/
│   ├── config/
│   │   └── db.js                        # MongoDB Mongoose connection
│   ├── controllers/
│   │   ├── authController.js            # User registration, login & JWT
│   │   ├── courseController.js          # Course CRUD & query filtering
│   │   ├── lessonController.js          # PATCH lesson progress & watch-time
│   │   ├── communityController.js       # Thread CRUD & replies
│   │   └── userController.js            # Profile, accessibility & leaderboard
│   ├── middleware/
│   │   ├── authMiddleware.js            # JWT protection middleware
│   │   ├── roleMiddleware.js            # RBAC (learner/instructor/admin)
│   │   ├── loggerMiddleware.js          # Custom request logger (chaining)
│   │   └── errorMiddleware.js           # 404 & Centralized error handler
│   ├── models/
│   │   ├── User.js                      # User Mongoose schema
│   │   ├── Course.js                    # Course & Lesson Mongoose schema
│   │   ├── Enrollment.js                # Enrollment & Progress schema
│   │   └── CommunityThread.js           # Community Thread & Reply schema
│   ├── routes/
│   │   ├── authRoutes.js                # /api/auth routes
│   │   ├── courseRoutes.js              # /api/courses routes
│   │   ├── communityRoutes.js           # /api/community routes
│   │   └── userRoutes.js                # /api/users routes
│   ├── seed/
│   │   └── seedData.js                  # Database seeder script
│   ├── tests/
│   │   ├── BeyonDextra_API_Postman_Collection.json  # Postman test collection
│   │   └── testApi.js                   # Automated CLI test suite
│   ├── public/                          # Static assets (express.static)
│   ├── .env.example                     # Backend env template
│   ├── package.json                     # Backend dependencies
│   └── server.js                        # Express server entry point
│
├── src/
│   ├── components/
│   │   ├── accessibility/               # Accessibility toggle & drawer panel
│   │   ├── layout/                      # Accessible Header, Footer, Layout
│   │   ├── video/                       # VideoPlayer with Sign Language PiP
│   │   ├── quiz/                        # Interactive Quiz player
│   │   └── ui/                          # Reusable accessible UI primitives
│   ├── contexts/
│   │   ├── AccessibilityContext.tsx     # Global accessibility settings & TTS
│   │   ├── AuthContext.tsx              # JWT Auth & user session state
│   │   └── LanguageContext.tsx          # Multi-language support
│   ├── hooks/
│   │   ├── useCourseData.ts             # Course & lesson progress hook
│   │   ├── useCourses.ts                # Courses listing hook
│   │   └── useVoice.ts                  # Voice STT & ElevenLabs TTS
│   ├── pages/
│   │   ├── Index.tsx                    # Landing Page
│   │   ├── Courses.tsx                  # Courses catalog & filters
│   │   ├── CourseDetail.tsx             # Course overview & syllabus
│   │   ├── LessonPlayer.tsx             # Lesson player, transcript & quiz
│   │   ├── Community.tsx                # Discussion forum & threads
│   │   ├── Gamification.tsx             # XP, badges, streaks & leaderboard
│   │   ├── Profile.tsx                  # Learner profile & achievements
│   │   ├── Login.tsx                    # User login
│   │   └── Register.tsx                 # User registration
│   ├── services/
│   │   └── api.ts                       # HTTP client for REST backend
│   ├── App.tsx                          # Route definitions & providers
│   ├── index.css                        # Design system & accessibility CSS classes
│   └── main.tsx                         # React root entry
│
├── .gitignore                           # Ignored files (including .env)
├── package.json                         # Root project scripts
├── tailwind.config.ts                   # Tailwind configuration
└── vite.config.ts                       # Vite configuration
```

---

## 🚀 5. Installation & Execution Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MongoDB](https://www.mongodb.com/) (Local Community Server running on `27017` or MongoDB Atlas URI)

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
Create a `.env` file inside the `backend/` directory (refer to `backend/.env.example`):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/beyondextra
JWT_SECRET=beyondextra_super_secure_jwt_secret_key_2026
JWT_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5173
```

### Step 3: Seed Database with Initial Data
Use a fresh development database. Seeding replaces existing data.

Run the database seed script to populate all 15 MongoDB collections (users, courses, quizzes, enrollments, community threads, AI chat, knowledge base, events, testimonials, languages, playlists, site content, badges, rewards, tickets, and settings):
```bash
npm run seed
```
> **Default Demo Logins**:
> - **Learner**: `learner@beyondextra.com` / `password123`
> - **Instructor**: `instructor@beyondextra.com` / `password123`
> - **Admin**: `admin@beyondextra.com` / `password123`

### Step 3B: Share the Exact MongoDB Database With Team Members
All application data lives in MongoDB. To let all team members access and collaborate on the **exact same live database**:
1. **Recommended — Shared Cloud DB (MongoDB Atlas Free Tier)**:
   - Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, and allowlist `0.0.0.0/0` (or teammates' IPs) under *Network Access*.
   - Put the Atlas connection string into `backend/.env`:
     ```env
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/beyondextra?retryWrites=true&w=majority
     ```
   - Export your current local database and import it into Atlas (or run `npm run seed` directly against Atlas):
     ```bash
     npm run db:export   # Exports all collections to backend/seed/snapshot.json
     npm run db:import   # Imports snapshot.json into the target MONGODB_URI
     ```
   - Share that same `MONGODB_URI` in each teammate's `backend/.env` so everyone reads/writes the identical shared database.
2. **Same Wi-Fi / LAN Option**:
   - The Express API listens on `0.0.0.0:5000` and Vite runs with `host: true`. Teammates on the same Wi-Fi can open `http://<YOUR_LOCAL_IP>:5173` in their browser and the frontend automatically routes API requests to `http://<YOUR_LOCAL_IP>:5000/api`.

### Step 4: Run the Application
You can run the backend and frontend in separate terminals:

**Terminal 1 (Backend)**:
```bash
npm run server
# Express API runs at http://localhost:5000
```

**Terminal 2 (Frontend)**:
```bash
npm run client
# Vite React app runs at http://localhost:5173
```

---

## 📡 6. RESTful API Endpoints Specification

All HTTP methods (**GET, POST, PUT, DELETE, PATCH**) are implemented across the REST API:

| HTTP Method | Endpoint | Description | Auth Required | Parameters / Body | Status Codes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/health` | Server healthcheck & uptime | No | None | `200` |
| **POST** | `/api/auth/register` | Register new user account | No | `{ name, email, password, role }` | `201`, `400` |
| **POST** | `/api/auth/login` | Authenticate user & return JWT | No | `{ email, password }` | `200`, `400`, `401` |
| **GET** | `/api/auth/me` | Fetch logged-in user profile | **Yes (Bearer)** | Header: `Authorization` | `200`, `401` |
| **GET** | `/api/courses` | List courses with filtering & pagination | No | Query: `category`, `level`, `search`, `sort`, `page`, `limit` | `200` |
| **GET** | `/api/courses/:id` | Get single course with lessons | No | Route: `:id` | `200`, `404` |
| **POST** | `/api/courses` | Create new course | **Yes (Instructor/Admin)** | `{ title, description, category, level, modules }` | `201`, `400`, `403` |
| **PUT** | `/api/courses/:id` | Update existing course details | **Yes (Instructor/Admin)** | Route: `:id`, Body: updated fields | `200`, `403`, `404` |
| **DELETE** | `/api/courses/:id` | Delete course from platform | **Yes (Admin)** | Route: `:id` | `200`, `403`, `404` |
| **GET** | `/api/courses/:courseId/progress` | Get student course completion status | **Yes (Bearer)** | Route: `:courseId` | `200`, `401` |
| **PATCH** | `/api/courses/:courseId/lessons/:lessonId/progress` | Update lesson watch time & completion | **Yes (Bearer)** | Route: `:courseId`, `:lessonId`<br>Body: `{ watchTimeSeconds, completed }` | `200`, `400`, `401`, `404` |
| **GET** | `/api/community` | List forum threads | No | Query: `category`, `search`, `sort` | `200` |
| **GET** | `/api/community/:id` | View discussion thread & replies | No | Route: `:id` | `200`, `404` |
| **POST** | `/api/community` | Create new discussion thread | **Yes (Bearer)** | Body: `{ title, content, category }` | `201`, `400`, `401` |
| **POST** | `/api/community/:id/reply` | Post reply to discussion thread | **Yes (Bearer)** | Route: `:id`, Body: `{ content }` | `201`, `400`, `401`, `404` |
| **PUT** | `/api/community/:id` | Edit discussion thread | **Yes (Author/Admin)** | Route: `:id`, Body: updated content | `200`, `403`, `404` |
| **DELETE** | `/api/community/:id` | Delete discussion thread | **Yes (Author/Admin)** | Route: `:id` | `200`, `403`, `404` |
| **GET** | `/api/users/profile` | Get full learner profile & stats | **Yes (Bearer)** | None | `200`, `401` |
| **PUT** | `/api/users/profile` | Update learner bio & avatar | **Yes (Bearer)** | Body: `{ name, bio, avatar }` | `200`, `401` |
| **PATCH** | `/api/users/accessibility` | Save customized accessibility preferences | **Yes (Bearer)** | Body: `{ highContrast, dyslexiaFont, largeText, textToSpeech, speechToText }` | `200`, `401` |
| **GET** | `/api/users/leaderboard` | Get gamification leaderboard | No | None | `200` |

---

## 🧪 7. Testing & Verification

### Option A: Automated CLI Test Suite
With the server running on port 5000, run:
```bash
npm run test:api
```
This tests all major endpoints including invalid authentication, bad input requests, and protected routes.

### Option B: Postman Collection
1. Open **Postman**.
2. Click **Import** and choose [BeyonDextra_API_Postman_Collection.json](backend/tests/BeyonDextra_API_Postman_Collection.json).
3. The collection is pre-configured with environment variables (`{{baseUrl}}`, `{{authToken}}`).
4. Running the collection executes successful (200, 201) and unsuccessful (400, 401, 403, 404) requests.

---

## 🌐 8. Deployment Recommendations
- **Frontend**: Can be deployed on Vercel, Netlify, or GitHub Pages.
- **Backend**: Can be deployed on Render, Railway, or AWS EC2.
- **Database**: MongoDB Atlas cloud cluster.

### Catalog, language, voice search and tutor setup

A new empty MongoDB database receives six courses with graded lessons on API startup. Sign in to open the course catalog, lessons, videos, or quizzes. Visitors can see featured course summaries on the home page.

With MongoDB running, `npm run client -- --open` starts Vite and the Express API together on one port. If MongoDB is unavailable, the app reports this and retries the connection. For separate production deployments, set `VITE_API_URL` to the HTTPS API URL ending in `/api` before building the frontend, and set the API's `CLIENT_URL` to the frontend origin.

Guests can ask topic questions using Wikipedia reference search. For open-ended tutoring and follow-ups, sign in and configure one provider in `backend/.env` (for example `GROQ_API_KEY` or `OPENAI_API_KEY`). Alternatively, run Ollama locally and set `OLLAMA_MODEL` to an installed model. Restart the API after changing these settings. Course videos and online reference answers require network access.

The language menu changes translated interface labels. Course material stays in its authored language. Both search boxes on Courses support dictation in browsers with speech recognition. Grant microphone access on HTTPS or localhost. The accessibility button in the header opens display, reading and keyboard settings.


### Indian Sign Language in the lesson player

The Python introduction and introductory HTML video have in-player ISL topic companions from Inclusive Mentoring Academy. These play independently. An instructor-supplied synchronized interpreter track takes precedence and retains its original language.

To enable optional signing of English lesson transcripts or notes through the SignISL website widget, set `VITE_SIGNISL_WIDGET_KEY` to a **public browser widget key** issued for your deployment, then restart Vite or rebuild. The widget loads when the learner opens the text signing view. Its sandbox receives the lesson text. This integration does not transcribe the audio or synchronize generated signing to the video.
