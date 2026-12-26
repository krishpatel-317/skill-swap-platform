# SkillSwap

A full-stack peer-learning platform where people teach what they know and learn what they need through **direct 1-on-1 swaps**, **3-person learning circles** (`A → B → C → A`), and **protected one-way sessions**.

- **Live site**: `https://YOUR-APP.vercel.app` *(replace after deploying to Vercel)*
- **API health check**: `https://YOUR-API.onrender.com/health` *(replace after deploying to Render)*
- **Legacy v1 snapshot**: tag `v1-rest-api` on `main`
- **CI status**: GitHub Actions runs backend tests and frontend build on push/PR (`.github/workflows/ci.yml`)

---

## Screenshots

*(Add real screenshots captured from your deployed app in `docs/screenshots/` and update these paths — no stock or invented images.)*

| Landing (Light / Dark) | Dashboard & Matching | Sessions & Passport |
| --- | --- | --- |
| `docs/screenshots/landing.png` | `docs/screenshots/dashboard.png` | `docs/screenshots/passport.png` |

---

## Features

- **Authentication & account safety**
  - Signup, login, logout, public/private profile editing, and password change
  - Email verification via HTTP API (Resend) with hashed, expiring, single-use links and resend action
  - Forgot/reset password with hashed, expiring (30 min), single-use links and no account enumeration
  - IP-based rate limiting on login, registration, forgot password, and resend verification
  - Strict ownership & participant-only visibility (strangers and admins cannot read private swap requests, circles, sessions, or chat)
- **Skills & discovery**
  - Separate `TEACH` and `LEARN` skills with categories, levels, and verified `https://` proof links
  - Search, category/level/intent filters, sorting, and pagination (authenticated)
- **Matching**
  - Direct 1-on-1 swaps prioritized first
  - 3-person learning circles (`A teaches B, B teaches C, C teaches A`) that activate only when all three accept
- **Sessions, credits & disputes**
  - 2–3 goals per session, meeting link, strict state machine (`REQUESTED`, `ACCEPTED`, `COMPLETED`, `CANCELLED`, `DISPUTED`)
  - 3 welcome credits once after email verification; 0 fee for swaps and circles
  - One-way fee: 2 credits before first teaching session, 1 after; 1 deposit credit locked by each participant
  - Completion by mutual confirmation or automatically 48h after scheduled end with no dispute
  - Cancel 12h+ early refunds everything; late cancel or no-show sends that person's deposit to the other and refunds the fee
  - Admin dispute resolution queue with confirmation dialogs
  - +2 bonus credits for every 5 distinct learners taught
  - Row-locked wallet updates (`SELECT ... FOR UPDATE`), unique idempotency keys, and append-only credit history
- **Reviews, Passport & Payments**
  - Both participants can review once each after completion; automatic average rating calculation
  - Public shareable Skills Passport (`/passport/:username`) with privacy toggle (never exposes email or wallet)
  - Razorpay **TEST mode** credit pack checkout verified on the server via constant-time HMAC-SHA256 *(no real money charged)*
- **Additional capabilities**
  - Group classes (max 5 learners; host requires ≥ 5 completed teaching sessions and ≥ 4.5 rating) with optional priority enrollment
  - 7-day profile boost (2 credits)
  - In-app notifications with unread badge & filters
  - Real-time session chat over WebSocket (STOMP with JWT verification) plus persistent history
- **Production polish**
  - Warm **Oxblood & Brass** theme with balanced Light & Dark modes (`Fraunces` + `DM Sans`)
  - Footer, Privacy, Terms, and Contact pages, favicon, per-page titles, and Open Graph tags

---

## Architecture Diagram

```mermaid
flowchart LR
    U[Browser / Mobile] --> FE["React + Vite + Tailwind\n(Vercel)"]
    FE -- "HTTPS REST + Bearer JWT" --> BE["Spring Boot 4 API\nJava 25 Docker (Render)"]
    FE -- "WSS / STOMP Chat" --> BE
    BE -- "JDBC + Flyway V1-V9" --> DB[("PostgreSQL 17\n(Neon)")]
    BE -- "HTTP API" --> Mail["Resend Email API"]
    BE -- "Orders API + HMAC verify" --> RZP["Razorpay TEST Mode"]
    FE -- "Checkout Popup" --> RZP
```

---

## Database Diagram (`V1`–`V9`)

```mermaid
erDiagram
    users ||--o{ email_verification_tokens : verifies
    users ||--o{ password_reset_tokens : resets
    users ||--o{ skills : owns
    skills ||--o{ skill_proof_links : proves
    users ||--|| wallets : owns
    wallets ||--o{ credit_ledger : logs
    users ||--o{ payment_orders : buys
    users ||--o{ swap_requests : participates
    circles ||--o{ circle_members : has
    users ||--o{ circle_members : joins
    sessions ||--o{ session_goals : tracks
    sessions ||--o{ session_confirmations : confirms
    sessions ||--o| session_disputes : disputes
    sessions ||--o{ chat_messages : contains
    sessions ||--o{ reviews : receives
    users ||--o{ teaching_milestones : earns
    group_classes ||--o{ group_class_enrollments : enrolls
    users ||--o{ notifications : receives
```

---

## Production Deployment Guide (Vercel + Render + Neon)

### 1. Database — Neon (PostgreSQL 17)
1. Create a project at https://neon.tech and copy your connection details (host, database name, user, password).
2. Convert the host/db into a JDBC URL with SSL required:
   ```text
   jdbc:postgresql://<your-neon-host>/<db-name>?sslmode=require
   ```
3. Flyway automatically creates and migrates tables `V1`–`V9` on backend startup.

### 2. Backend — Render (Docker)
1. In Render, create a **New Blueprint** from this repo (uses `render.yaml`) **or** create a **Web Service**:
   - **Runtime**: Docker
   - **Dockerfile Path**: `./backend/Dockerfile`
   - **Docker Context**: `./backend`
   - **Health Check Path**: `/health`
2. Set these **environment variables** in Render:

| Variable | Value |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` *(disables demo seed accounts, enforces Resend + live Razorpay TEST keys)* |
| `DB_URL` | `jdbc:postgresql://<neon-host>/<db>?sslmode=require` |
| `DB_USERNAME` | Your Neon DB username |
| `DB_PASSWORD` | Your Neon DB password |
| `JWT_SECRET` | Random string, minimum 32–64 characters |
| `APP_FRONTEND_URL` | Your Vercel URL (e.g. `https://your-app.vercel.app`) — no trailing slash |
| `MAIL_PROVIDER` | `resend` |
| `RESEND_API_KEY` | Your Resend API key (`re_...`) |
| `MAIL_FROM` | Verified sender (e.g. `SkillSwap <no-reply@your-domain.com>`) |
| `RAZORPAY_KEY_ID` | Razorpay **TEST** key ID (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | Razorpay **TEST** key secret |
| `RAZORPAY_MOCK_MODE` | `false` |
| `RATE_LIMIT_ENABLED` | `true` |

### 3. Frontend — Vercel (React + Vite)
1. Import this repository in Vercel.
2. Set **Root Directory** to `frontend`. (`vercel.json` already configures SPA fallback rewrites.)
3. Framework Preset: **Vite** · Build Command: `npm run build` · Output Directory: `dist`.
4. Set these **environment variables** in Vercel:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | Your Render backend URL (e.g. `https://skillswap-backend.onrender.com`) — no trailing slash |
| `VITE_CONTACT_EMAIL` | Your real support email for `/contact` |

5. After Vercel assigns your URL, update `APP_FRONTEND_URL` on Render to match so CORS, email verification links, and password reset links work cleanly.

---

## Local Development

### With Docker Compose
```powershell
copy .env.example .env
# Edit .env and set JWT_SECRET (32+ chars). Leave SPRING_PROFILES_ACTIVE=dev for local demo seed accounts.
docker compose up --build
```
- Frontend: http://localhost:5173
- Backend: http://localhost:8080 (health: `/health`)
- PostgreSQL: `localhost:5433`

### Running Tests Locally
```powershell
cd backend
.\mvnw.cmd test
```
```powershell
cd frontend
npm run build
```

> **Note on scaling**: The built-in rate limiter uses an in-memory sliding window per instance. If you scale the backend to multiple instances, back it with Redis.
