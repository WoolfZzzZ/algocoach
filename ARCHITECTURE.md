# AlgoCoach — System Architecture & Technical Specifications

AlgoCoach is a personalized competitive programming coaching platform designed to analyze a user's Codeforces submissions, detect algorithmic weaknesses, generate a personalized Problem of the Day and targeted practice problems, integrate Gemini AI for coaching insights, and maintain daily automated synchronization via cron jobs.

---

## 1. Overall System Architecture

AlgoCoach follows a decoupled client-server architecture with specialized backend subsystems:

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (React.js + Tailwind CSS)"]
        UI["React SPA (Vite / React Router)"]
        AuthContext["Auth Context (JWT In-Memory + LocalStorage)"]
        DashboardView["Interactive Performance Dashboard"]
        ProblemViews["Problem of the Day & Practice Problems"]
        InsightsView["Gemini AI Coaching Insights"]
    end

    subgraph GatewayLayer ["Network & Security Layer"]
        CORS["CORS Middleware"]
        AuthMid["JWT Auth Middleware (Bearer Token)"]
        RateLimit["Rate Limiting & Safety Guard"]
    end

    subgraph BackendLayer ["Express Backend (Port 5050)"]
        RestRouters["Express REST Routers (/api/auth, /api/codeforces, /api/analytics, etc.)"]
        CFService["Codeforces Service (REST Polling & Submissions Deduplicator)"]
        RecEngine["Deterministic Recommendation Engine (Scoring & Exclusion)"]
        GeminiService["Gemini AI Service (Insights & Explanations)"]
        CronJobs["Daily Cron Scheduler (node-cron)"]
    end

    subgraph DatabaseLayer ["MongoDB (algocoach Database)"]
        UsersCol[("users")]
        CFProfilesCol[("codeforces_profiles")]
        ProblemsCol[("problems")]
        SubmissionsCol[("submissions (Unique Index)")]
        AnalyticsCol[("analytics")]
        RecsCol[("recommendations (Unique Date Index)")]
    end

    subgraph ExternalServices ["External APIs"]
        CF_API["Codeforces Official REST API"]
        GEMINI_API["Google Gemini AI API"]
    end

    UI -->|HTTP Requests / Bearer JWT| CORS
    CORS --> AuthMid
    AuthMid --> RestRouters
    RestRouters --> CFService
    RestRouters --> RecEngine
    RestRouters --> GeminiService
    CronJobs --> CFService
    CronJobs --> RecEngine
    CronJobs --> GeminiService
    CFService -->|Fetch Submissions & Profile| CF_API
    GeminiService -->|Generate Coaching Feedback| GEMINI_API
    RestRouters --> DatabaseLayer
    CFService --> DatabaseLayer
    RecEngine --> DatabaseLayer
    CronJobs --> DatabaseLayer
```

---

## 2. Directory Structure

Everything for AlgoCoach is stored strictly in `C:\Users\Ashutosh\OneDrive\Desktop\Projects\AlgoCoach`:

```text
AlgoCoach/
├── ARCHITECTURE.md
├── README.md
├── server/
│   ├── config/
│   │   ├── env.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── codeforcesController.js
│   │   ├── analyticsController.js
│   │   └── recommendationController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── CodeforcesProfile.js
│   │   ├── Problem.js
│   │   ├── Submission.js
│   │   ├── Analytics.js
│   │   ├── Recommendation.js
│   │   └── index.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── codeforcesRoutes.js
│   │   ├── analyticsRoutes.js
│   │   └── recommendationRoutes.js
│   ├── services/
│   │   ├── codeforces/
│   │   │   └── codeforcesService.js
│   │   ├── recommendation/
│   │   │   └── recommendationEngine.js
│   │   └── gemini/
│   │       └── geminiService.js
│   ├── jobs/
│   │   └── dailySyncJob.js
│   ├── utils/
│   │   ├── apiResponse.js
│   │   └── token.js
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── app.js
│   ├── server.js
│   ├── testDatabase.js
│   └── testAuth.js
└── client/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── hooks/
    │   ├── pages/
    │   ├── services/
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

---

## 3. Database Schema Blueprint & Collection Relationships

The MongoDB database (`algocoach`) utilizes 6 logical collections:

1. **`users`:** Stores core credentials, password hashes, linked Codeforces handle, and timestamps.
2. **`codeforces_profiles`:** 1-to-1 cache with `User` containing rating, maxRating, rank, avatar, and contest statistics.
3. **`problems`:** Codeforces problem catalog with rating, tags, contestId, index, and compound search index.
4. **`submissions`:** All user submissions with **Strict Deduplication** via compound unique index `{ userId: 1, cfSubmissionId: 1 }`.
5. **`analytics`:** Pre-calculated user metrics including weak tags, solvedByRating histogram, solvedByTag distribution, and acceptance rate.
6. **`recommendations`:** Daily recommendation bundles containing 1 Problem of the Day and 5 practice problems, with unique daily index `{ userId: 1, date: 1 }`.

---

## 4. Recommendation Engine Formulation

The deterministic scoring algorithm evaluates candidate problems:

$$\text{Score} = S_{\text{difficulty}} + S_{\text{weak\_tag}} + S_{\text{diversity}} - P_{\text{attempted}} - P_{\text{solved}}$$

Where:
- $S_{\text{difficulty}} = \max(0, 100 - |R_{\text{problem}} - (R_{\text{user}} + \Delta)| \times 0.2)$
- $S_{\text{weak\_tag}} = +50$ if candidate problem belongs to user's identified weak tags
- $P_{\text{solved}} = \infty$ (Strictly excluded if verdict was `OK`)
- $P_{\text{attempted}} = 30$ if attempted in last 7 days without acceptance
