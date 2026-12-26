# SkillSwap Platform

A full-stack peer-learning web application where anyone can teach what they know and learn what they need — through **direct 1-on-1 swaps**, **3-person learning circles** (`A → B → C → A`), and **escrow-protected one-way sessions**.

> Legacy REST API snapshot is tagged as `v1-rest-api` on `main`. All full-stack work lives on branch `fullstack`.

---

## Tech Stack

- **Backend**: Java 25, Spring Boot 4.0.3, Spring Security (stateless JWT), Spring Data JPA, Hibernate 7, Flyway
- **Database**: PostgreSQL 17 (with Flyway migrations `V1`–`V8`; in-memory H2 PostgreSQL mode for automated tests)
- **Frontend**: React 19, Vite 6, Tailwind CSS v4, React Router, Lucide Icons (dark & light mode)
- **Payments**: Razorpay TEST mode (server-side order creation + constant-time HMAC-SHA256 signature verification)
- **Containers**: Docker & Docker Compose (multi-stage builds, non-root runtime, Nginx SPA fallback)

---

## Project Structure

```text
skill-swap-platform/
├── backend/                  # Spring Boot REST API
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/skillswap/
│       │   ├── config/       # DataInitializer (dev only), GlobalExceptionHandler
│       │   ├── controller/   # Auth, User, Skill, SwapRequest, Matching, Circle,
│       │   │                 # Session, Review, Passport, Wallet, Payment, AdminDispute
│       │   ├── dto/          # Request/Response JSON contracts
│       │   ├── entity/       # JPA entities mapped to PostgreSQL tables
│       │   ├── repository/   # Spring Data JPA + JOIN FETCH + row locks
│       │   ├── security/     # JwtService, JwtAuthenticationFilter, SecurityConfig
│       │   └── service/      # Business rules, matching, escrow, Razorpay, email
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── db/migration/ # Flyway V1..V8 SQL migrations
│       └── test/java/com/skillswap/  # 22 integration tests (security, concurrency, escrow, payments, chat, group classes)
├── frontend/                 # React + Vite + Tailwind SPA
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/
│       ├── api/client.js     # JWT fetch wrapper
│       ├── context/          # AuthContext, ThemeContext
│       ├── components/       # Layout, reusable UI primitives
│       └── pages/            # Landing, Auth, VerifyEmail, Dashboard, Skills,
│                             # Matches, Sessions, Wallet, Profile, Passport, AdminDisputes
├── docker-compose.yml
├── .env.example              # Copy to .env (never commit .env!)
└── README.md
```

---

## How Credit & Escrow Rules Work

- **Signup bonus**: `+3` credits after verifying email (strictly **once per account**, even if email changes).
- **Swaps & 3-person circles**: `0` fee. A circle becomes `ACTIVE` only when **all 3 members accept**.
- **One-way session fee**: `2` credits if the learner has never completed a session as teacher, otherwise `1`. Teacher receives the same amount.
- **Deposit**: Each participant locks **`1` deposit credit** (learner locks fee + deposit on request; teacher locks deposit on accept).
- **Completion**: Both confirm, OR automatically `48` hours after scheduled end time if no dispute is open.
- **Cancel 12+ hours before start**: Everything refunded to both participants.
- **Late cancel (< 12h) or no-show**: That person's deposit goes to the other participant; fee is refunded.
- **Disputes**: Credits stay locked until an `ADMIN` resolves (`COMPLETE_NORMAL`, `REFUND_ALL`, `PENALIZE_TEACHER`, `PENALIZE_LEARNER`).
- **Teaching milestone**: `+2` bonus credits for every `5` **distinct** learners taught.
- **Safety**: Every wallet mutation uses `SELECT ... FOR UPDATE` row locks (sorted IDs to avoid deadlocks), unique `idempotency_key` in the append-only `credit_ledger`, and PostgreSQL `CHECK (>= 0)` constraints.

---

## Security Highlights

- Registration **never** accepts a `role` field from clients (always `USER`).
- Users can update **only their own** account.
- Skill owner and swap sender are **always** derived from the verified JWT — never from request body IDs.
- Swap requests, circles, and sessions are **strictly participant-only** (even `ADMIN` gets `403` on private records; admins resolve disputes through `/admin/disputes`).
- Both participants can review once each (`UNIQUE (session_id, reviewer_id)`).
- Email verification tokens are stored **hashed (SHA-256)**, single-use, and expire after 24h.
- `GET /skills` requires authentication; `GET /passport/{username}` is public only if `passportPublic=true` and never leaks email or wallet info.
- Razorpay prices come strictly from the server and signatures are verified using constant-time HMAC-SHA256.

---

## Demo Accounts (Dev Profile Only)

Disabled automatically under `prod` and `test` profiles. Default password: `demo123` (override via `DEMO_PASSWORD`).

| Username | Role | Verified | Credits | Notes |
| --- | --- | --- | --- | --- |
| `admin` | `ADMIN` | Yes | 0 | Resolves session disputes |
| `alice` | `USER` | Yes | 3 | Teaches Java & React · wants UI/UX |
| `bob` | `USER` | Yes | 3 | Teaches UI/UX & SQL · wants Python |
| `charlie` | `USER` | Yes | 3 | Teaches Python & Data · wants Java |
| `dana` | `USER` | No | 0 | Unverified demo user (tests verification flow) |

`alice → charlie (Java) → bob (Python) → alice (UI/UX)` forms a ready-to-test **3-person circle**!

---

## Quick Start — Docker Compose (Recommended)

```bash
cp .env.example .env
# Edit .env and set a strong JWT_SECRET (32+ random characters)
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8080
- PostgreSQL: `localhost:5432`

---

## Local Development (Without Docker)

### 1. Create the PostgreSQL database
```sql
CREATE DATABASE skillswapdb;
```

### 2. Run the Backend
```powershell
cd backend
$env:DB_URL="jdbc:postgresql://localhost:5432/skillswapdb"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="your_postgres_password"
$env:JWT_SECRET="replace-with-a-random-secret-at-least-32-characters"
.\mvnw.cmd spring-boot:run
```

### 3. Run the Frontend
```powershell
cd frontend
npm install
npm run dev
```

### 4. Run Automated Tests
```powershell
cd backend
.\mvnw.cmd test
```
Runs 22 integration tests (security fixes, JWT, email verification, search/pagination, wallet idempotency, 10-thread double-spend race test, matching/circles, session state machine/escrow/auto-complete/disputes, reviews/passport, Razorpay signature verification, group classes, boost, notifications, and chat).

---

## Deployment Checklist

1. **Database**: Provision managed PostgreSQL 17 (e.g., Neon, Supabase, Railway, or RDS). Flyway applies `V1`–`V8` automatically on backend startup.
2. **Backend** (Railway / Render / Fly.io / VPS with Docker):
   - Build from `./backend/Dockerfile`.
   - Set environment variables:
     - `SPRING_PROFILES_ACTIVE=prod` *(disables demo seed accounts!)*
     - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
     - `JWT_SECRET` (strong 32–64 byte random string)
     - `APP_FRONTEND_URL` (your deployed frontend domain, for CORS & email links)
     - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_MOCK_MODE=false`
     - SMTP credentials once you replace `LoggingEmailService` with `JavaMailSender`
3. **Frontend** (Vercel / Netlify / Nginx Docker):
   - Set `VITE_API_BASE_URL=https://your-backend-domain`.
   - Build command: `npm run build` · Publish directory: `dist`.
   - Configure SPA rewrite (`/* → /index.html`).
4. **Verify**: Check HTTPS, CORS, `/auth/register`, email verification, wallet ledger, Razorpay test payment signature check, and `/admin/disputes` access.

---

## Roadmap / Completed Later Features

- [x] Group classes (max 5 learners; teacher requires ≥5 completed sessions & ≥4.5 rating)
- [x] Real-time chat via WebSocket (STOMP + JWT auth + persistent REST history)
- [x] In-app notifications
- [x] Priority booking & 7-day profile boost
