# Learnova

### Learn Smarter. Assess Better.

An AI-powered Learning Management and Assessment Platform built with React, Node.js, Express, MongoDB Atlas, and Groq. Instructors turn study materials into reviewed, timed quizzes, and students browse courses, enroll, study materials, attempt randomized assessments, and track their performance.

- **Frontend (Vercel):** [https://learnova-ai-powered-lms-and-assessm.vercel.app](https://learnova-ai-powered-lms-and-assessm.vercel.app)
- **Backend API (Render):** [https://learnova-api-n1ra.onrender.com](https://learnova-api-n1ra.onrender.com)
- **Health Check:** [https://learnova-api-n1ra.onrender.com/api/health](https://learnova-api-n1ra.onrender.com/api/health)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Features](#2-features)
3. [Technology Stack](#3-technology-stack)
4. [Architecture](#4-architecture)
5. [Application Workflows](#5-application-workflows)
6. [Project Structure](#6-project-structure)
7. [Local Installation and Setup](#7-local-installation-and-setup)
8. [Environment Variables](#8-environment-variables)
9. [AI Integration and Guardrails](#9-ai-integration-and-guardrails)
10. [Security Measures](#10-security-measures)
11. [Assessment Integrity](#11-assessment-integrity)
12. [Key Technical Decisions](#12-key-technical-decisions)
13. [Deployment Guide (Vercel, Render & MongoDB Atlas)](#13-deployment-guide-vercel-render--mongodb-atlas)
14. [Testing and Verification](#14-testing-and-verification)
15. [Known Limitations and Future Improvements](#15-known-limitations-and-future-improvements)
16. [Screenshots and Demo](#16-screenshots-and-demo)
17. [Project Documentation](#17-project-documentation)

---

## 1. Overview

Learnova separates instructor authoring workflows from student learning and assessment experiences within a clean **Editorial Academia** interface (`client/src/index.css`, `docs/DESIGN_SYSTEM.md`):

- **Instructors** manage courses, upload PDF/DOCX materials, generate draft multiple-choice questions via Groq, explicitly review and approve questions, publish snapshotted quizzes, and inspect submitted course results.
- **Students** discover published courses, enroll, download course materials, complete timed randomized quizzes with refresh recovery, view server-calculated results, and track their complete attempt history.

---

## 2. Features

### Instructor Panel
- **Authentication:** Registration and login (`instructor` role via `HttpOnly` cookie).
- **Overview Dashboard (`/instructor`):** Authoring workflow summary and live listing of the instructor's own courses.
- **Course Management (`/instructor/courses`):** Create, edit, publish, and unpublish courses.
- **Material Management (`/instructor/courses/:courseId`):** Upload PDF, DOC, and DOCX study materials (up to `MAX_FILE_SIZE_MB`, default `10 MB`), download originals, and delete records safely.
- **AI Question Generation:** Generate **1–5 draft MCQ questions** per request from successfully extracted course materials using Groq (`openai/gpt-oss-120b`).
- **Question Review (`/instructor/courses/:courseId/questions`):** Filter by review status or material, edit questions (resetting approved/rejected items back to `draft`), and explicitly approve or reject drafts.
- **Quiz Management (`/instructor/courses/:courseId/quizzes`):** Create and edit draft quizzes from approved questions, publish (creating an immutable snapshot), and unpublish without breaking active student attempts.
- **Course Results (`/instructor/courses/:courseId/results`):** View submitted student attempts, quiz filter, and summary metrics calculated from returned results (with truncation notice when hitting the API limit).
- **Enrollment Roster API:** `GET /api/courses/:courseId/enrollments` (backend implemented; dedicated instructor UI page not yet built).

### Student Panel
- **Authentication:** Registration and login (`student` role via `HttpOnly` cookie).
- **Student Dashboard (`/student`):** Enrolled courses, real quiz progress summary, and recent submitted quiz activity.
- **Course Catalog (`/student/courses`):** Browse published courses and enroll (handles duplicate enrollment gracefully).
- **Course Learning Page (`/student/courses/:courseId`):** View course info, download materials via credentialed blob requests, and open published quizzes.
- **Quiz Instructions (`/student/quizzes/:quizId`):** Review duration, question count, instructions, and one-attempt policy before starting.
- **Timed Quiz Runner (`/student/quizzes/:quizId/attempt`):** Server-authoritative countdown timer, single-question focus view, question navigator, `sessionStorage` answer persistence across refreshes, confirmation dialog, and duplicate-submit protection.
- **Quiz Result (`/student/quizzes/:quizId/result`):** Server-calculated score, percentage, duration, and timestamps (honest `Expired` state with no fabricated score).
- **Attempt History (`/student/attempts`):** Displays all of the student's `In Progress`, `Submitted`, and `Expired` attempts (`GET /api/student/attempts`) with **Resume Quiz**, **View Results**, and **View Status** actions.

---

## 3. Technology Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| Language | JavaScript (ESM) | Node.js `22.x` pinned in `server/package.json` |
| Frontend | React / React DOM | `^19.0.0` |
| Frontend Tooling | Vite | `^6.2.0` (`@vitejs/plugin-react ^4.3.4`) |
| Routing | React Router DOM | `^7.18.8` |
| Styling & UI | Tailwind CSS v4 / `shadcn/ui` primitives | `tailwindcss ^4.1.0`, `lucide-react ^1.94.0`, `cva`, `clsx`, `tailwind-merge` |
| Backend | Node.js / Express | `express ^5.1.0` |
| Database / ODM | MongoDB Atlas / Mongoose | `mongoose ^9.13.6` (transactions supported) |
| AI Provider | Groq API (`groq-sdk`) | `^1.6.0` (Chat Completions, `openai/gpt-oss-120b`) |
| Validation | Zod | `^4.6.7` |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` + `cookie-parser` | `^9.0.3` / `^3.0.3` / `^1.4.7` (`HttpOnly` cookies) |
| File Handling | `multer` / `pdf-parse` / `jszip` / `mammoth` | `^2.5.0` / `^2.4.5` / `^3.10.2` / `^1.13.1` |
| Deployment | Vercel (frontend) & Render (backend) | SPA rewrite via `client/vercel.json`, `trust proxy` enabled |

---

## 4. Architecture

```mermaid
flowchart TD
    U[Student / Instructor Browser] --> FE[React 19 + Vite Frontend<br/>Vercel]
    FE -->|Credentialed REST API<br/>HttpOnly JWT Cookie| API[Express 5 REST API<br/>Render]

    API --> MW[Security Middleware<br/>CORS • CSRF Origin Guard • Auth • RBAC<br/>Ownership & Enrollment Checks]

    MW --> DB[(MongoDB Atlas<br/>Mongoose 9)]
    MW --> FILES[Private File Storage<br/>server/uploads]
    FILES --> EXT[Document Extraction<br/>pdf-parse • jszip + mammoth]
    EXT --> DB

    MW --> QG[Question Generation Service<br/>tokenBudget.js • 8,000 TPM Limit]
    QG --> GROQ[Groq Chat Completions API<br/>openai/gpt-oss-120b]
    GROQ --> VAL[Strict Zod Validation<br/>Unique Options • Exact Answer Match]
    VAL -->|Atomic Transaction| DB

    MW --> ASSESS[Assessment Engine<br/>Snapshots • Fisher-Yates Randomization<br/>Server Expiry & Scoring]
    ASSESS --> DB
```

**Core Mongoose models (`server/src/models/`):** `User`, `Course`, `Material`, `Question`, `Enrollment`, `Quiz`, and `QuizAttempt`.

---

## 5. Application Workflows

### Instructor Authoring Flow
1. Register or sign in as an instructor.
2. Create a draft course and upload PDF or DOCX study materials.
3. Backend validates magic bytes, stores the file privately, and extracts bounded text (`extractedText`, max `50,000` chars).
4. Request 1–5 AI-generated draft MCQs from a processed material.
5. Review, edit, approve, or reject each question in the Question Bank (editing resets non-draft questions to `draft`).
6. Create a draft quiz from approved questions and publish it (atomically snapshotting questions into `Quiz.snapshotQuestions`).
7. Monitor submitted attempts on the course Results page.

### Student Assessment Flow
1. Register or sign in as a student.
2. Browse published courses and enroll (`POST /api/student/courses/:courseId/enroll`).
3. Open the enrolled course to download study materials and view published quizzes.
4. Open a quiz's instructions and start an attempt (`POST /api/student/quizzes/:quizId/attempts`).
5. Backend creates a unique `{ student, quiz }` attempt with server-set `startedAt`/`expiresAt` and an immutable, Fisher-Yates randomized `attemptSnapshot`.
6. Answer questions, refresh safely (`GET /api/student/quizzes/:quizId/attempt` + scoped `sessionStorage`), and submit before expiry (`POST /api/student/quizzes/:quizId/attempts/submit`).
7. View the server-calculated result (`/student/quizzes/:quizId/result`) and full history (`/student/attempts`).

---

## 6. Project Structure

```text
Learnova/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── instructor/       # CourseForm, CourseCard, Material*, Question*, QuizForm
│   │   │   ├── shared/           # PageHeader, EmptyState, ErrorState, LoadingState, StatusBadge
│   │   │   ├── ui/               # shadcn/ui primitives (button, input, label, card, badge, alert, separator, skeleton)
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── hooks/useAuth.js
│   │   ├── layouts/              # AuthLayout, InstructorLayout, StudentLayout
│   │   ├── lib/utils.js          # cn() utility
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx, RegisterPage.jsx
│   │   │   ├── instructor/       # InstructorHome, Courses, CourseMaterials, CourseQuestions, CourseQuizzes, CourseResults
│   │   │   └── student/          # StudentHome, CourseCatalog, StudentCourse, QuizInstructions, QuizRunner, QuizResult, StudentAttempts
│   │   ├── services/             # api.js, auth, course, material, question, quiz, student
│   │   ├── App.jsx, main.jsx, index.css
│   ├── .env.example
│   ├── components.json, jsconfig.json, vite.config.js, vercel.json
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/               # db.js, env.js
│   │   ├── controllers/          # auth, course, enrollment, material, question, quiz, results, studentAttempt, studentMaterial, studentQuiz
│   │   ├── middleware/           # auth, role, csrf, error, upload, requireEnrollment
│   │   ├── models/               # User, Course, Material, Question, Enrollment, Quiz, QuizAttempt
│   │   ├── routes/               # 11 modular Express routers mounted under /api
│   │   ├── services/             # documentExtraction, groq, questionGeneration
│   │   ├── utils/                # appError, jwt, fileSecurity, tokenBudget, quiz.serializers, *.validation.js
│   │   ├── app.js, server.js
│   ├── uploads/                  # Private uploaded files (gitignored)
│   ├── .env.example
│   └── package.json
├── docs/DESIGN_SYSTEM.md
├── PRD.md, PROJECT_RULES.md, ARCHITECTURE.md, DECISIONS.md, API_SPEC.md, TASKS.md, WORKING.md
└── README.md
```

---

## 7. Local Installation and Setup

### Prerequisites
- **Node.js 22.x** and **npm**
- **MongoDB Atlas** (recommended — required for multi-document transactions on AI question persistence and quiz publishing; standalone local MongoDB without replica set mode does not support transactions)
- **Groq API key** (for AI question generation)
- **Git**

### Step 1: Clone the Repository
```bash
git clone https://github.com/harshpreet284/Learnova_AI-Powered_LMS_and_Assessment_Platform
cd "Learnova- AI-Powered LMS & Assessment Platform"
```

### Step 2: Backend Setup
```bash
cd server
npm install
```
Copy `server/.env.example` to `server/.env` and fill in your values (never commit `.env`). Then start the API:
```bash
npm run dev    # node --watch src/server.js
# or for production:
npm start      # node src/server.js
```
Backend runs on `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### Step 3: Frontend Setup
In a second terminal:
```bash
cd client
npm install
```
Optionally copy `client/.env.example` to `client/.env` (defaults to `http://localhost:5000/api`). Then start Vite:
```bash
npm run dev    # node ./node_modules/vite/bin/vite.js
# production build / preview:
npm run build
npm run preview
```
Open the local URL displayed by Vite (default `http://localhost:5173`).

---

## 8. Environment Variables

### Backend (`server/.env`)
| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PORT` | No | `5000` | Server port (platform-managed on Render) |
| `NODE_ENV` | Yes | `development` | Set to `production` on Render (`SameSite=None; Secure` cookies) |
| `MONGODB_URI` | Yes | — | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | — | Strong random secret (32+ bytes) for signing JWTs |
| `GROQ_API_KEY` | Yes (for AI) | — | Groq API key (server-side only) |
| `GROQ_MODEL` | Yes (for AI) | `openai/gpt-oss-120b` | Configurable Groq model ID |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Exact allowed CORS & CSRF origin (no trailing slash) |
| `MAX_FILE_SIZE_MB` | No | `10` | Maximum uploaded file size in MB |
| `MAX_EXTRACTED_TEXT_LENGTH` | No | `50000` | Maximum stored extracted text length (characters) |

*(Note: `GEMINI_API_KEY` and `GEMINI_MODEL` remain as unused legacy placeholders in `server/.env.example` and `server/src/config/env.js`; the active AI integration uses Groq exclusively.)*

### Frontend (`client/.env`)
| Variable | Required | Default | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes (prod) | `http://localhost:5000/api` | Full backend API base URL including `/api` |

---

## 9. AI Integration and Guardrails

Learnova integrates the official **`groq-sdk`** Chat Completions API (`server/src/services/groq.service.js`, `questionGeneration.service.js`, `utils/tokenBudget.js`).

### Generation Pipeline
1. Verifies authentication, `instructor` role, course ownership, material-to-course match, and `extractionStatus === "processed"`.
2. Loads `Material.extractedText` server-side and applies a conservative **`8,000` TPM token budget** (`tokenBudget.js`), selecting verbatim heading/sentence-aware excerpts when documents exceed budget.
3. Calls Groq with strict `response_format: { type: "json_schema", strict: true }` and a `30s` timeout (`maxRetries: 2` with exponential backoff for transient errors only: `429`, `500`, `502`, `503`, `504`, network resets).
4. Strictly parses and validates output in Zod (`validateAiQuestionBatch`): exact requested count (**`1–5` questions**), `4` distinct normalized options, exact single `correctAnswer` match, near-duplicate stem rejection (Jaccard `>= 0.85`), and stripping of any model-supplied IDs/ownership/status.
5. Inserts validated questions atomically inside a **MongoDB transaction** with `reviewStatus: "draft"` (zero partial saves on failure).
6. Instructor review and explicit approval are mandatory before any question can be added to a quiz.

### Prompt-Injection Mitigation (Honest Limitation)
Extracted document text is treated as **untrusted input** and wrapped in `<source_material>` delimiters with explicit instructions to ignore embedded commands. This is a **prompt-level mitigation, not a security boundary** — it does not guarantee resistance against prompt injection or prove factual accuracy, which is why human review is required before publication.

### Error Handling
Provider errors are mapped to safe `AppError` responses (`413` token limit, `429` rate limit, `502` malformed/empty upstream response, `503` unconfigured/unavailable, `504` timeout). API keys (`gsk_...`, `Bearer ...`) are redacted from server logs and never sent to the browser.

---

## 10. Security Measures

- **Password Hashing:** `bcryptjs` (12 salt rounds); `passwordHash` excluded by default (`select: false`).
- **JWT Authentication:** Stored exclusively in an `HttpOnly` cookie (`learnova_token`, `7d` expiry). Uses `sameSite: "lax", secure: false` in development and `sameSite: "none", secure: true` in production with matching clear-cookie attributes on logout.
- **CORS & CSRF:** Explicit `CLIENT_URL` allowlist with `credentials: true` plus `csrfOriginGuard` validating `Origin`/`Referer` on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Reverse Proxy:** `app.set("trust proxy", 1)` configured in `server/src/app.js` for Render's TLS-terminating proxy.
- **RBAC & Ownership:** Public registration permits only `student` or `instructor` (never `admin`). Backend middleware enforces roles, course/material ownership, and active student enrollments.
- **File Upload Security:** Extension, MIME type, size limit, and **magic-byte signatures** (`%PDF-`, OLE2, ZIP) verified in `fileSecurity.js`; DOCX archives checked for `[Content_Types].xml`, `word/document.xml`, max `2,000` entries, and max `50 MB` uncompressed size. Files are stored privately under UUID filenames in `server/uploads/` with path-traversal guards, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, and safe RFC 5987 `Content-Disposition: attachment` headers.
- **Allowlisted Serializers:** Explicit `toSafeJSON()` and student-safe allowlists exclude secrets, `passwordHash`, `storedFilename`, `extractedText`, `email` (in instructor results), and answer keys.

---

## 11. Assessment Integrity

- **Immutable Quiz Snapshots:** Publishing a quiz atomically copies approved questions into `Quiz.snapshotQuestions` (`select: false`) and increments `snapshotVersion`. Later question edits or deletions do not alter published quizzes.
- **Immutable Attempt Snapshots:** Starting a new attempt captures `QuizAttempt.attemptSnapshot` (`select: false`, `immutable: true`). Existing attempts survive quiz unpublication, quiz republication, course unpublication, and inactive enrollment, and are always scored against their original snapshot.
- **Secure Randomization:** New attempts independently shuffle both question order and each question's answer options using an unbiased **Fisher-Yates shuffle** with `crypto.randomInt()`. The presented order is persisted in `attemptSnapshot` and never reshuffled on recovery or refresh.
- **One Attempt Per Student Per Quiz:** Enforced by a unique compound index `{ student: 1, quiz: 1 }` with `E11000` duplicate-key recovery.
- **Server-Side Timing & Scoring:** `startedAt` and `expiresAt` are assigned server-side. Late submissions (`now > expiresAt`) are rejected (`409`) and atomically marked `expired` without fabricating a score. Conditional atomic `findOneAndUpdate` prevents concurrent double submissions. Client-supplied `score`, `status`, and `submittedAt` are rejected (`422`).
- **Pre-Submission Secrecy:** `correctAnswer`, `explanation`, `sourceQuestionId`, `attemptSnapshot`, and `snapshotQuestions` are never returned in student quiz, attempt, submission, or result payloads.

---

## 12. Key Technical Decisions

- **Separate `Question` collection:** Questions exist independently of quizzes so instructors can edit, approve, or reject AI drafts before assembling assessments.
- **Two-layer snapshotting:** `Quiz.snapshotQuestions` protects published quizzes from question-bank edits; `QuizAttempt.attemptSnapshot` protects in-progress attempts from quiz republication/unpublication.
- **`HttpOnly` cookies over `localStorage`:** Reduces token-exposure risk in client scripts, paired with `credentials: true` and origin validation.
- **Groq with strict token budgeting:** Keeps requests inside the free-tier `8,000` TPM budget without adding a heavy WASM tokenizer.
- **Database-aware health endpoint:** `GET /api/health` returns `200` only when MongoDB is connected (`503` otherwise) for accurate Render health checks.

---

## 13. Deployment Guide (Vercel, Render & MongoDB Atlas)

### 1. MongoDB Atlas
- Create a cluster (replica set required for transactions) and a database user with strong credentials.
- In **Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` with strong credentials if using dynamic IPs).

### 2. Backend — Render (Web Service)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `MONGODB_URI=<your-atlas-connection-string>`
  - `JWT_SECRET=<strong-random-secret>`
  - `GROQ_API_KEY=<your-groq-api-key>`
  - `GROQ_MODEL=openai/gpt-oss-120b`
  - `CLIENT_URL=https://learnova-ai-powered-lms-and-assessm.vercel.app` *(exact origin, no trailing slash)*
  - `MAX_FILE_SIZE_MB=10` *(optional)*
  - `MAX_EXTRACTED_TEXT_LENGTH=50000` *(optional)*
- *`PORT` is injected automatically by Render.*

### 3. Frontend — Vercel
- **Framework Preset:** `Vite`
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL=https://learnova-api-n1ra.onrender.com/api`
- **SPA Routing:** `client/vercel.json` is already configured to rewrite `/(.*)` to `/index.html` so nested React Router paths work on direct load and refresh.

---

## 14. Testing and Verification

- **No `npm test` script** is configured in `client/package.json` or `server/package.json`.
- **Production build:** `cd client && npm run build` — verified succeeding (`vite v6.4.6`).
- **Dependency audits:** `server` (`npm audit --omit=dev`) and `client` (`npm audit`) verified with **`0 vulnerabilities`**.
- **Backend API & integration verification:** Modular `.mjs` test suites were executed against live MongoDB Atlas (`learnova`) covering auth/RBAC/CSRF, courses, enrollment & access control, student material access, quizzes, publication snapshots, attempt recovery snapshots, Fisher-Yates randomization, submission/scoring/hardening, results, and student attempt history (`GET /api/student/attempts`).
- **Pending manual QA:** Automated frontend unit/component tests are not configured, and interactive end-to-end browser QA across live viewports (`375px`, `768px`, `1280px+`) should be performed manually after deployment.

---

## 15. Known Limitations and Future Improvements

### Current Limitations
- **Ephemeral file storage on Render Free Tier:** Uploaded files are written to local disk (`server/uploads/`) and may be lost on restarts, spin-downs, or redeployments. Use a Render Persistent Disk or object storage (S3/R2) for durable production storage.
- **Legacy `.doc` extraction unsupported:** Binary `.doc` uploads are stored, but text extraction is marked `failed`.
- **No OCR support:** Scanned or image-only PDFs contain no extractable text and fail extraction.
- **AI generation constraints:** Limited to `1–5` MCQs per request under a conservative `8,000` TPM free-tier budget; oversized documents select one representative excerpt rather than processing the entire file.
- **Single question type:** 4-option MCQs only.
- **No instructor enrollment roster UI:** `GET /api/courses/:courseId/enrollments` exists on the backend without a dedicated UI screen.
- **Session-scoped unsent answers:** In-progress quiz selections are stored in browser `sessionStorage` per tab until final submission.
- **Bounded result listings:** Instructor course results return up to `100` records by default (max `200`) without offset/cursor pagination.
- **Cross-domain cookie caveat:** Strict browser privacy settings (e.g., Safari ITP) can block third-party `SameSite=None` cookies across separate root domains (`vercel.app` ↔ `onrender.com`).

### Future Improvements
- Migrate file storage to persistent cloud object storage (Cloudflare R2 / AWS S3).
- Support short-answer / true-false questions and OCR for scanned PDFs.
- Add instructor enrollment roster UI and paginated/exportable result reports.
- Add automated frontend component and Playwright E2E tests.
- Deploy frontend and backend on custom subdomains of a shared root domain to avoid third-party cookie restrictions.

---

## 16. Screenshots

### Login and Registration
![Learnova Login](docs/screenshots/login.png)

### Instructor Dashboard
![Instructor Dashboard](docs/screenshots/instructor_dashboard.png)


### Student Dashboard
![Student Dashboard](docs/screenshots/student_dashboard.png)

### Timed Quiz
![Quiz Runner](docs/screenshots/quiz_timer.png)

### Results
![Quiz Results](docs/screenshots/result.png)

---
