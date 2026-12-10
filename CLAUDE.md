# Bloom — CLAUDE.md

## Project Overview

Bloom is a period-tracking PWA for a single user. React 19 + TypeScript frontend, FastAPI backend, PostgreSQL database. Mobile-first (390×844px, iPhone-sized).

---

## Working Agreement

- **This is a learning project.** Claude acts as PM and reviewer. The developer writes all code themselves.
- **Claude writes code only when explicitly asked.**
- Tickets are tracked via GitHub Issues (labels: `epic`, `auth`, `tracking`, `frontend`, `backend`, `pwa`, `sharing`).
---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` |
| Icons | Lucide React |
| Routing | react-router-dom v7 |
| HTTP | Axios |
| Backend | FastAPI (Python 3.12) |
| ORM | SQLAlchemy (fully async, asyncpg driver) |
| Migrations | Alembic (async via `run_sync` pattern) |
| Auth | JWT (python-jose) + bcrypt (passlib + bcrypt==4.0.1); Google sign-in via `httpx` (authorization-code flow) |
| Calendar | react-day-picker v10 |
| PWA | vite-plugin-pwa (Workbox, app shell precache only) |
| Tests | pytest (backend, `poetry run pytest`) |
| DB | PostgreSQL 16 (Docker) |
| Python env | Poetry (pyproject.toml — no requirements.txt) |

---

## Running the Project

```bash
# Postgres
docker compose up -d

# Backend (from /backend)
poetry run dev          # or: poetry run uvicorn server.main:app --reload
poetry run pytest -q    # backend tests

# Frontend (from /frontend)
npm run dev

# Penpot MCP server (from C:\Users\dhruv\penpot\mcp)
pnpm run bootstrap
```

The Penpot MCP server must be running **before** starting Claude Code for the tools to appear. It listens at `http://localhost:4401/mcp`.

---

## Repository Structure

```
bloom/
├── docker-compose.yml
├── SPEC.md                          # Full product spec — source of truth
├── docs/pwa-ios-checklist.md        # Manual iPhone test steps (#28)
├── backend/
│   ├── pyproject.toml
│   ├── .env                         # DATABASE_URL, SECRET_KEY, Google vars (see .env.example)
│   ├── .env.example
│   ├── alembic/
│   │   ├── env.py                   # Async Alembic setup
│   │   └── versions/                # users → daily logs → unique log/day → partner_shares → auth_provider
│   ├── tests/                       # pytest: cycle logic, prediction, Google OAuth helpers/endpoints
│   └── server/
│       ├── main.py                  # FastAPI app + CORS
│       ├── database.py              # Async engine + get_db
│       ├── logic/cycle.py           # Pure cycle maths + prediction (no DB/FastAPI imports)
│       ├── models/                  # user, daily_log (+ child tables), partner_share
│       ├── schemas/                 # user, daily_logs, cycle, sharing
│       ├── crud/                    # user, logs, cycle, sharing
│       ├── service/                 # user, logs, cycle, sharing, google_oauth
│       ├── routers/
│       │   ├── __init__.py          # api_router aggregator
│       │   └── auth.py, logs.py, cycle.py, sharing.py
│       └── utils/
│           ├── auth.py              # JWT + bcrypt helpers
│           └── dependencies.py      # get_current_user, get_data_owner_id (owner_id access resolution)
└── frontend/
    ├── package.json
    ├── vite.config.ts               # React, Tailwind, VitePWA
    ├── public/                      # favicon.svg + PWA icons
    └── src/
        ├── index.css                # Tailwind import + CSS vars
        ├── App.tsx                  # Routes
        ├── api/                     # client (axios), log, cycle, sharing
        ├── components/              # AppLayout, BottomNav, CalendarView, CalendarDay, InstallPrompt, GoogleButton, pickers…
        ├── context/AuthContext.tsx
        ├── utils/                   # date, cycle (phase labels/tips), nav (safe ?next=)
        └── pages/
            ├── auth/                # Login, Register, GoogleCallbackPage
            ├── home/DashboardPage.tsx
            ├── logging/             # CalendarPage, DailyLogPage
            ├── profile/ProfilePage.tsx      # account + partner sharing
            └── sharing/             # AcceptInvitePage, PartnerViewPage
```

Current branch: `main`.

**Routes:** public `/login`, `/register`, `/auth/callback` (Google), `/accept/:token`. Protected (inside `AppLayout` with the bottom nav): `/` (dashboard), `/calendar`, `/log/:date`, `/profile`, `/partner/:ownerId` (read-only view of a partner's calendar). The old `/Calender` and `/DailyLog/:date` paths redirect.

**Completed pages:** Login, Register (both with "Continue with Google"), Dashboard, Calendar (flow colours, activity/medication dots, predicted days, phase card), Daily Log, Profile (account + partner sharing), Accept invite, Partner view.

**Not built / open:** #28 (iPhone PWA test, needs a real device). Contraception tickets #18–20 were closed without code (the medication toggle replaced them).

---

## Design System

CSS variables are defined in `frontend/src/index.css`.

| Token | Value | Usage |
|---|---|---|
| `--rose` | `#e85d75` | Primary accent, buttons, active states |
| `--text-primary` | `#1a1a2e` | Body text |
| `--text-secondary` | `#6b6b8a` | Labels, hints |
| `--input-bg` | `#fafafc` | Input field backgrounds |
| `--border` | `#e8e8f0` | Input/card borders |
| Page bg | `#f8f8fc` | App-level background |
| Font | Inter | All text |
| Input radius | 10px | `rounded-[10px]` |
| Button radius | 12px | `rounded-[12px]` |

### Flow intensity color scale

| Level | Hex | Text color |
|---|---|---|
| Spotting | `#FDDDE6` | dark |
| Light | `#F9A8BF` | dark |
| Medium | `#E85D75` | white |
| Heavy | `#9B1B35` | white |
| Predicted | `#FFE8EC` | dark |
| Activity dot | `#8B5CF6` (violet) | — |
| Medication dot | `#10B981` (emerald) | — |

### Reusable input pattern (from SPEC.md)

```tsx
<div className="relative flex items-center">
  <Mail size={16} className="absolute left-4 text-[#6b6b8a]" />
  <input
    className="w-full pl-11 pr-4 h-12 rounded-[10px] bg-[#fafafc] border border-[#e8e8f0] text-sm placeholder:text-[#b3b3c0] focus:outline-none focus:border-[#e85d75]"
    placeholder="you@example.com"
    type="email"
  />
</div>
```

---

## Backend Patterns

### Layer order
`router → service → crud → DB`

### Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Creates user, returns `UserOutput` |
| POST | `/auth/login` | public | Returns JWT `Token` |
| GET | `/auth/me` | protected | Returns current user (`display_name`, `auth_provider`) |
| GET | `/auth/google/login` | public | 307 to Google; 503 if Google isn't configured |
| GET | `/auth/google/callback` | public | Validates signed `state`, exchanges the code, finds/links/creates the user, redirects to `${FRONTEND_URL}/auth/callback#token=<jwt>` (or `/login?error=oauth_state\|oauth_failed`) |
| POST | `/logs` | protected | Create or update the log for a date (one log per user per day) |
| GET | `/logs/{date}` | protected | One day's log (404 if none); accepts `?owner_id=` |
| GET | `/logs?start_date=&end_date=` | protected | Logs in a range; accepts `?owner_id=` |
| GET | `/cycle/prediction?today=` | protected | Phase, cycle day, next period, fertile window, confidence, next 3 periods; accepts `?owner_id=` |
| POST | `/sharing/invite` | protected | Create an invite link for a partner email (no email is sent) |
| POST | `/sharing/accept/{token}` | protected | Accept an invite (logged-in email must match) |
| GET | `/sharing/my-shares` | protected | Invites I've sent |
| GET | `/sharing/shared-with-me` | protected | Accepted shares where I'm the partner |
| DELETE | `/sharing/{id}` | protected | Revoke or remove (owner or partner; 404 for anyone else) |

`owner_id` access: `get_data_owner_id` returns your own id by default, or another user's id only if they have an accepted share with you (else 403). Sharing is read-only; writes always act as the current user.

### Protecting a whole router
```python
api_router.include_router(some_router, dependencies=[Depends(get_current_user)])
```

### Pydantic v2
- Use `model_config = {"from_attributes": True}` (not `orm_mode`)
- Use actual types: `id: uuid.UUID`, `created_at: datetime`

### User model columns
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | default uuid4 |
| email | String | unique, indexed, not null |
| hashed_password | String | nullable (Google-only accounts have none) |
| google_id | String | nullable, unique |
| display_name | String | nullable |
| auth_provider | String | `"password"` (default) or `"google"` |
| created_at | DateTime | default utcnow |

### DB credentials (local dev)
```
DATABASE_URL=postgresql+asyncpg://dhruv:dhruv@localhost:5432/bloom_db
SECRET_KEY=bloom_auth123
```

### Google sign-in env vars (backend/.env; see `.env.example`)
```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback
FRONTEND_URL=http://localhost:5173
```
Leave the id/secret blank to disable Google sign-in (`/auth/google/login` then returns 503). The redirect URI must also be listed as an authorized redirect URI on the Google OAuth client.

---

## Penpot (Design)

High-fidelity wireframes for all 5 screens live in Penpot ("Screens" page):

| Frame | x offset | Nav active |
|---|---|---|
| Login | 0 | — |
| Register | 430 | — |
| Dashboard | 860 | Home |
| Calendar | 1290 | Calendar |
| Daily Log | 1720 | Log |

All five screens are implemented. The Profile, partner view, accept-invite page and install banner have no Penpot design (they reuse the design system).

**To use Penpot MCP tools:** start the server first (`pnpm run bootstrap` from `C:\Users\dhruv\penpot\mcp`), then start Claude Code. Tools appear as `mcp__penpot__*`.

---
