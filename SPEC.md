# Bloom — Project Spec

## What is Bloom?
A period tracking PWA for a single user. React (TypeScript) + Vite frontend, FastAPI backend, PostgreSQL DB.

**Core features:**
- Period / cycle tracking
- Cycle phase prediction (simple average-based)
- Daily flow intensity logging (none / spotting / light / medium / heavy)
- Sexual activity tracking
- Contraception tracking
- Partner calendar sharing

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 (via `@tailwindcss/vite` plugin) |
| Icons | Lucide React |
| Routing | react-router-dom v7 |
| HTTP client | Axios |
| Backend | FastAPI (Python 3.12) |
| ORM | SQLAlchemy (fully async, asyncpg driver) |
| Migrations | Alembic (async via `run_sync` pattern) |
| Auth | JWT (python-jose), bcrypt password hashing (passlib + bcrypt==4.0.1) |
| DB | PostgreSQL 16 (Docker container) |
| Python env | Poetry (pyproject.toml, no requirements.txt) |

---
cd C:\Users\dhruv\penpot\mcp
pnpm run bootstrap
## Design System

- **Primary accent:** `#e85d75` (rose)
- **Text primary:** `#1a1a2e`
- **Text secondary:** `#6b6b8a`
- **Input background:** `#fafafc`
- **Border:** `#e8e8f0`
- **Font:** Inter
- **Style:** Soft / minimal, white background, rounded inputs (radius 10px), rounded buttons (radius 12px)
- **Mobile-first:** 390×844px frames (iPhone-sized)

CSS variables are defined in `frontend/src/index.css`:
```css
--rose: #e85d75;
--text-primary: #1a1a2e;
--text-secondary: #6b6b8a;
--border: #e8e8f0;
--input-bg: #fafafc;
```

Login and Register screens have been designed in Figma (file: "Bloom — UI Design", key: `CQS1sJ2R6qfimDrKLmBPq7`).

---

## Repository Structure

```
bloom/
├── docker-compose.yml          # PostgreSQL 16 container
├── docs/                       # e.g. pwa-ios-checklist.md
├── backend/                    # FastAPI: server/{models,schemas,crud,service,routers,logic,utils}, alembic/, tests/
└── frontend/                   # React: src/{api,components,context,pages,utils}, public/ (PWA icons)
```

The full, current tree (with every router, page and component) is in `CLAUDE.md`.

---

## Backend — Key Patterns

### Layer order
`router → service → crud → DB`

### Database
```python
# backend/.env
DATABASE_URL=postgresql+asyncpg://dhruv:dhruv@localhost:5432/bloom_db
SECRET_KEY=bloom_auth123
```
Docker Compose runs Postgres on port 5432 (user/pass/db = dhruv/dhruv/bloom_db).

### Auth flow
- `POST /auth/register` → creates user, returns `UserOutput`
- `POST /auth/login` → validates credentials, returns JWT `Token`
- `GET /auth/me` → protected, returns current user

### Protected routes pattern
```python
# In routers/__init__.py — add dependency to protect a whole router:
api_router.include_router(some_router, dependencies=[Depends(get_current_user)])
```

### Pydantic v2
- Use `model_config = {"from_attributes": True}` (not `orm_mode`)
- Use actual types: `id: uuid.UUID`, `created_at: datetime` (not `str`)

### User model columns
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | default uuid4 |
| email | String | unique, indexed, not null |
| hashed_password | String | nullable (for future Google OAuth) |
| google_id | String | nullable, unique |
| display_name | String | nullable |
| created_at | DateTime | default utcnow |

---

## What's Done

| Ticket | Description | Status |
|---|---|---|
| #1 | FastAPI health endpoint + CORS | ✅ Done |
| #2 | Frontend scaffold (Vite + React + TS) | ✅ Done |
| #3 | PostgreSQL via Docker Compose | ✅ Done |
| #4 | SQLAlchemy async setup | ✅ Done |
| #5 | Alembic migrations (users table) | ✅ Done |
| #6 | User model + register endpoint | ✅ Done |
| #7 | Login endpoint + JWT | ✅ Done |
| #8 | Auth dependency (`get_current_user`) | ✅ Done |
| #9 | Frontend Login/Register pages | ✅ Done |
| #10 | Auth context + token storage | ✅ Done |
| #11 | DailyLog model & migration | ✅ Done |
| #12 | CRUD API for daily logs | ✅ Done |
| #13 | Frontend log entry form | ✅ Done |
| #14 | Frontend calendar view (colours, dots, predicted days, phase card) | ✅ Done |
| #15 | Cycle calculation logic | ✅ Done |
| #16 | Prediction API endpoint | ✅ Done |
| #17 | Frontend dashboard | ✅ Done |
| #18–20 | Contraception tracking | ⛔ Descoped (closed without code; medication logging replaced it) |
| #21 | Partner share model & migration | ✅ Done |
| #22 | Invite / accept / list / revoke API | ✅ Done |
| #23 | Partner read access (`owner_id`) | ✅ Done |
| #24 | Profile page + partner sharing UI | ✅ Done |
| #25 | Partner view (read-only calendar) | ✅ Done |
| #26 | PWA manifest + service worker | ✅ Done |
| #27 | PWA icons + install prompt | ✅ Done |
| #28 | Test PWA install on iPhone | 🔲 Open: needs a real device (`docs/pwa-ios-checklist.md`) |
| #31 | Google OAuth backend endpoints | ✅ Done (real sign-in untested) |
| #32 | User model supports Google accounts | ✅ Done |
| #33 | Frontend "Continue with Google" | ✅ Done (real sign-in untested) |

---

## What's Next

Only things that need a person:

- **#28:** run `docs/pwa-ios-checklist.md` on an iPhone, then close the issue.
- **Google sign-in end to end:** the code is merged and tested with stubs. Someone needs to sign in once with a real Google account (OAuth client + redirect URI `http://localhost:8000/auth/google/callback`, account added as a test user, variables in `backend/.env`).
- **Decide:** whether contraception tracking (#18–20) is wanted after all. If so, it needs reopening and planning.
- **Known gaps from earlier tickets:** `DELETE /logs/{id}` (from #12), and protected-sex / symptom fields (from #13), were never built.
- **Before launch:** registration doesn't verify email ownership, which matters for linking Google accounts by email. Prediction is a simple average-based estimate, not medical advice.

---

## Running the Project

```bash
# Start Postgres
docker compose up -d

# Start backend (from /backend)
poetry run dev

# Start frontend (from /frontend)
npm run dev
```

---

## Working Agreements

- **This is a learning project** — Claude acts as PM/reviewer, not code writer. The developer writes all code themselves. Claude writes code only when explicitly asked.
- **GitHub Issues** are used for ticket tracking (labels: epic, auth, tracking, frontend, backend, pwa, sharing)
- **Branch:** `main` (feature branches merge via PR)
- **Penpot MCP** is configured for design generation (server runs locally on `http://localhost:4401/mcp` — must be started before use with `pnpm run bootstrap` from the cloned `penpot/mcp` directory)
