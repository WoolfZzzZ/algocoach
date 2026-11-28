# AlgoCoach — Personalized Competitive Programming Coach

AlgoCoach is a full-stack competitive programming coaching platform that analyzes user performance on Codeforces, identifies algorithmic strengths and weaknesses, produces deterministic daily problem recommendations, integrates Google Gemini for AI insights, and runs automated daily synchronization cron jobs.

---

## 🚀 Features

- **JWT Authentication & Security:** Secure registration, login, and session validation with bcrypt-hashed passwords.
- **Codeforces Integration:** Live user profile and submission polling with strict database deduplication.
- **Performance Analytics:** Comprehensive analysis of rating trajectories, acceptance rates, difficulty histograms, and tag distributions.
- **Algorithmic Weakness Detection:** Identifies categories with elevated error rates (e.g. Dynamic Programming, Graph Theory) where targeted practice yields high rating returns.
- **Deterministic Recommendation Engine:**
  - **1 Problem of the Day (POTD):** Calibrated to user rating (+50 to +150 delta) and weak tags.
  - **5 Calibrated Practice Problems:** Tiered progression (Confidence Builder, Weakness Target, Secondary Weakness, Skill Expander, Grand Challenge).
  - **Strict Solved-Problem Exclusion:** Guarantees already solved problems are never recommended.
- **Google Gemini AI Coaching:**
  - Executive assessment of student competitive trajectory.
  - Actionable guidance on conceptual weaknesses.
  - Interactive approach hints for specific problems.
  - Deterministic fallbacks to ensure 100% uptime.
- **Automated Daily Cron:** Scheduled synchronization of submissions, analytics re-computation, and recommendation generation.
- **Modern Responsive React Dashboard:** Built with React 18, Tailwind CSS, Lucide icons, and React Router.

---

## 📂 Project Structure

All files for AlgoCoach are stored strictly in this single folder:

```text
AlgoCoach/
├── ARCHITECTURE.md          # Complete architectural blueprint and diagrams
├── README.md                # System documentation and deployment guide
├── package.json             # Root runner scripts
├── server/                  # Node.js + Express Backend
│   ├── config/              # Environment and MongoDB configuration
│   ├── controllers/         # REST API route controllers
│   ├── middleware/          # JWT auth guard and error handling
│   ├── models/              # Mongoose schemas (User, CFProfile, Problem, Submission, Analytics, Rec)
│   ├── routes/              # Express API routers
│   ├── services/            # Codeforces, Recommendation Engine, Analytics, Gemini AI
│   ├── jobs/                # Daily cron automation scheduler
│   ├── utils/               # Standardized API response and JWT token utilities
│   ├── .env                 # Environment variables
│   ├── testDatabase.js      # Stage 3 database & deduplication test suite
│   ├── testAuth.js          # Stage 4 authentication test suite
│   ├── testCodeforces.js    # Stage 5 Codeforces integration test suite
│   ├── testAnalytics.js     # Stage 6 performance analytics test suite
│   ├── testRecommendations.js# Stage 7 recommendation engine test suite
│   ├── testGemini.js        # Stage 8 Gemini AI service test suite
│   ├── testCron.js          # Stage 9 cron automation test suite
│   └── testE2E.js           # Stage 11 & 12 complete full-stack integration test suite
└── client/                  # React + Vite + Tailwind CSS Frontend
    ├── src/
    │   ├── components/      # Navbar, RatingBadge, VerdictBadge, ExplainModal, ProtectedRoute
    │   ├── context/         # AuthContext with token & user management
    │   ├── pages/           # Dashboard, Recommendations, Practice, Analytics, Submissions, Coach
    │   ├── services/        # Axios API service module
    │   ├── App.jsx          # App root with routing
    │   └── main.jsx         # React DOM mount point
    ├── index.html           # HTML template
    └── vite.config.js       # Vite build & proxy config
```

---

## 🛠️ Quick Start

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** running on `127.0.0.1:27017`

### 2. Environment Configuration
The backend `.env` file is located at `server/.env`:
```ini
PORT=5050
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/algocoach
JWT_SECRET=super_secret_algocoach_jwt_token_key_2026_dev
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key_here
CLIENT_URL=http://localhost:5173
CRON_SCHEDULE=0 2 * * *
```

### 3. Run Backend & Frontend

#### Start Backend:
```bash
cd server
npm start
# Server runs on http://localhost:5050
```

#### Start Frontend:
```bash
cd client
npm run dev
# Frontend runs on http://localhost:5173
```

---

## 🧪 Automated Test Verification

All stages have independent and end-to-end verification suites:

```bash
cd server

# 1. Database schema, indexes, and strict deduplication
node testDatabase.js

# 2. Authentication, password hashing, and protected routes
node testAuth.js

# 3. Live Codeforces API polling & submission deduplication
node testCodeforces.js

# 4. Solved stats, histograms, and weakness detection
node testAnalytics.js

# 5. POTD, 5 practice problems, and solved problem exclusion
node testRecommendations.js

# 6. Gemini AI insights & fallback resilience
node testGemini.js

# 7. Scheduled cron execution & idempotent user synchronization
node testCron.js

# 8. Complete Full-Stack End-to-End Integration
node testE2E.js
```

---

## 🌐 Production Deployment Guide (Stage 14)

### 1. Backend Deployment (Docker / VPS / Render / Railway)
- Set environment variables in your production host (`NODE_ENV=production`, `PORT=5050`, `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`).
- Run `node server.js` using a process manager like **PM2**:
  ```bash
  npm install -g pm2
  pm2 start server.js --name algocoach-api
  ```

### 2. Frontend Deployment (Vercel / Netlify / Cloudflare Pages)
- Build production assets:
  ```bash
  cd client
  npm run build
  ```
- Deploy the resulting `client/dist` directory to your static hosting provider or serve via NGINX reverse proxy.
