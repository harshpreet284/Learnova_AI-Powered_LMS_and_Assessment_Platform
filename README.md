# Learnova

### Learn Smarter. Assess Better.

An AI-powered Learning Management and Assessment Platform that helps instructors turn study materials into quizzes and enables students to learn, practice, and track their performance.

> This README is an initial project draft. Replace placeholders and verify commands, screenshots, and implemented features before final submission.

## 1. Overview

Learnova is a web-based LMS and assessment platform.

Instructors can create courses, upload study materials, and generate quiz questions using the Gemini API. Generated questions can be reviewed, edited, and approved before publication.

Students can browse courses, enroll, access materials, attempt timed assessments, and view results.

## 2. Core Features

### Instructor Panel
- Instructor registration and login.
- Course creation and management.
- PDF and DOCX study-material uploads.
- AI-powered question generation.
- Review and edit generated questions.
- Approve or reject generated questions.
- Quiz creation and publishing.
- Student assessment result viewing.

### Student Panel
- Student registration and login.
- Browse published courses.
- Enroll in courses.
- Access course materials.
- Attempt timed quizzes.
- Randomized quiz questions and answer options.
- View assessment scores and basic progress.

### AI Integration
- Gemini API integration.
- Questions generated using uploaded study materials.
- Structured AI output validation.
- Instructor approval before publication.
- Basic safeguards against irrelevant or malicious document instructions.

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Language | JavaScript |
| Frontend | React |
| Frontend tooling | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js |
| API framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| AI | Gemini API (`@google/genai` SDK, configurable `GEMINI_MODEL`) |
| Auth | JWT via `HttpOnly` cookie (`student`/`instructor` registration only) |
| Version control | Git and GitHub |

## 4. Architecture

Learnova follows a client-server architecture:
- React provides the user interface.
- Express provides REST API endpoints.
- MongoDB stores application data.
- The backend processes uploaded documents.
- Gemini generates questions using extracted document content.
- Instructors review and approve questions.
- The backend validates and evaluates assessments.

See `ARCHITECTURE.md` for details.

## 5. Project Structure

```text
Learnova/
├── client/
│   └── src/
├── server/
│   └── src/
├── docs/
├── PRD.md
├── PROJECT_RULES.md
├── ARCHITECTURE.md
├── DECISIONS.md
├── API_SPEC.md
├── TASKS.md
├── WORKING.md
├── README.md
└── .gitignore
```

The final structure may change as implementation progresses.

## 6. Prerequisites

- Node.js and npm.
- MongoDB or a MongoDB Atlas account.
- Gemini API key.
- Git.

## 7. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Learnova
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model_name
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=10
MAX_EXTRACTED_TEXT_LENGTH=50000
```

Replace placeholders with your configuration. Never commit `.env`.

### Step 4: Start Backend

```bash
npm run dev
```

### Step 5: Install Frontend Dependencies

In another terminal:

```bash
cd client
npm install
```

### Step 6: Start Frontend

```bash
npm run dev
```

Open the local URL displayed by Vite.

**Note:** Verify the final scripts and commands against the actual `package.json` files.

## 8. AI Integration

The official `@google/genai` SDK generates quiz questions from instructor-uploaded course materials using a configurable model (`GEMINI_MODEL`).

General workflow:
1. Instructor uploads a document.
2. Backend validates actual file type (magic bytes) and extracts bounded text (`extractedText`).
3. Backend sends prepared content to Gemini.
4. Gemini returns structured JSON questions.
5. Backend validates the output (rejecting duplicate MCQ options and invalid answers).
6. Questions are stored independently in the `Question` collection as `pending`.
7. Instructor reviews and approves suitable questions; publishing a quiz snapshots them into the quiz.

The Gemini API key is stored on the backend and is never exposed to the frontend.

## 9. Security Measures

The application is designed to include:
- Password hashing and JWT auth via `HttpOnly` cookies (with `SameSite`, CORS `credentials: true`, and Origin-check CSRF mitigation).
- Role-based authorization (`student`/`instructor` public registration only; never `admin`).
- Backend request validation.
- Private document storage.
- Actual file-type (magic-byte) and size validation.
- One attempt per student per quiz, with active in-progress attempt recovery (`GET /api/quizzes/:quizId/attempts/me` and idempotent `POST`) and no restart of expired or completed attempts.
- Server-side quiz timing (rejecting submissions after `expiresAt`).
- Server-side score calculation from published quiz snapshots.
- Protection of correct answers before submission.
- Environment-based secret management.
- Validation of AI-generated questions (including unique MCQ options).

Only describe measures as implemented after they have been verified in the code.

## 10. Screenshots and Demo

Add screenshots after implementation:
- Login and registration.
- Instructor dashboard.
- Course creation.
- Document upload.
- AI question generation and review.
- Quiz publishing.
- Student dashboard.
- Student quiz interface.
- Assessment result.

**Demo video:** To be added.

## 11. Known Limitations

Expected limitations of the initial MVP may include:
- Limited question types.
- Basic progress tracking.
- Basic instructor analytics.
- Document extraction limitations for complex layouts.
- Dependence on Gemini API availability and usage limits.
- Initial file storage may need adaptation for production deployment.

Update this section to reflect actual limitations.

## 12. Future Improvements

- More assessment question types.
- Advanced analytics and reporting.
- Certificates.
- Course discussions.
- Improved document processing.
- Persistent cloud document storage.
- Enhanced AI feedback and learning assistance.
- More detailed student progress tracking.

## 13. Project Documentation

- `PRD.md` — Product requirements.
- `PROJECT_RULES.md` — Development and coding rules.
- `ARCHITECTURE.md` — System architecture.
- `DECISIONS.md` — Technical decisions and rationale.
- `API_SPEC.md` — REST API specification.
- `TASKS.md` — Development checklist.
- `WORKING.md` — Current project status.

## 14. Assignment Submission

**GitHub repository:** To be added.  
**Screenshots/demo:** To be added.  
**Project:** Learnova — AI-Powered LMS & Assessment Platform.
