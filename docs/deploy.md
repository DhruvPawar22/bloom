# Deploying Bloom

Bloom runs as two Vercel projects (frontend and API) plus one Neon Postgres database. GitHub Actions tests every change and, on `main`, migrates the database and deploys both projects.

```
 browser ──► Vercel project "bloom-web"  (frontend/, static Vite build, PWA)
    │
    └──────► Vercel project "bloom-api"  (backend/, FastAPI as a Python function)
                    │
                    └──► Neon Postgres (pooled connection)
```

The `backend/Dockerfile` is the portable alternative (Fly.io, Render, Cloud Run, a VPS, or `docker compose --profile api up`). The same code and environment variables work in both.

## One-time setup

### 1. Neon (database)
1. Create a project at neon.tech and keep the default database (`neondb`) and role.
2. In **Connect**, copy **two** connection strings:
   - **Pooled** (host contains `-pooler`): this is the app's `DATABASE_URL`.
   - **Direct** (no `-pooler`): this is `MIGRATION_DATABASE_URL`, used only to run migrations.
3. Paste them as they are. `postgresql://…?sslmode=require&channel_binding=require` is converted automatically (`server/db_url.py`).

### 2. Vercel (two projects)
Create both with **Add New → Project → Import**, but **don't** let Vercel deploy from Git: GitHub Actions does the deploying, so either disconnect the Git repository in *Settings → Git* or skip connecting it and create the projects with `vercel link` from each folder.

| | `bloom-api` | `bloom-web` |
|---|---|---|
| Root directory | `backend` | `frontend` |
| Framework | Other (FastAPI app exposed by `backend/index.py`) | Vite |

Set these **environment variables in each Vercel project** (Settings → Environment Variables, Production):

`bloom-api`

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** string |
| `SECRET_KEY` | long random string: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `CORS_ORIGINS` | the frontend URL, e.g. `https://bloom-web.vercel.app` (comma-separate more than one) |
| `FRONTEND_URL` | same frontend URL (Google sign-in redirects back here) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from Google Cloud (optional; blank disables Google sign-in) |
| `GOOGLE_REDIRECT_URI` | `https://<api-url>/auth/google/callback` |

`bloom-web`

| Variable | Value |
|---|---|
| `VITE_API_URL` | the API URL, e.g. `https://bloom-api.vercel.app` (no trailing slash) |

`VITE_API_URL` is baked in at build time, so changing it needs a new deploy.

### 3. Google sign-in (if you use it)
In Google Cloud Console → your OAuth client, add `https://<api-url>/auth/google/callback` to **Authorized redirect URIs** (keep the localhost one for development). While the consent screen is in *Testing*, only listed test users can sign in.

### 4. GitHub (CI/CD)
Repository → Settings → Secrets and variables → Actions.

| Kind | Name | Where to get it |
|---|---|---|
| Secret | `VERCEL_TOKEN` | vercel.com/account/tokens |
| Secret | `VERCEL_ORG_ID` | `.vercel/project.json` after `vercel link` (`orgId`) |
| Secret | `VERCEL_BACKEND_PROJECT_ID` | `backend/.vercel/project.json` (`projectId`) |
| Secret | `VERCEL_FRONTEND_PROJECT_ID` | `frontend/.vercel/project.json` (`projectId`) |
| Secret | `MIGRATION_DATABASE_URL` | Neon **direct** string |
| Variable | `BACKEND_URL` | production API URL (for the health check after deploy) |
| Variable | `FRONTEND_URL` | production frontend URL |

Until the secrets exist, the deploy job skips itself with a message; CI still runs. The workflow is `.github/workflows/ci.yml`. The deploy job runs in a GitHub *environment* called `production`, created automatically on first use; add required reviewers to it if you want a manual approval before each deploy.

## How a deploy works
1. A pull request runs CI: backend tests (against a real Postgres), frontend lint and build, Docker image build.
2. Merging to `main` runs CI again, then:
   1. Export a pinned `requirements.txt` from `poetry.lock` (so Vercel installs exactly the versions the tests ran with), then `alembic upgrade head` against Neon (using `MIGRATION_DATABASE_URL`).
   2. Deploy the API, then the frontend, to Vercel production.
   3. Check `GET /health` on the API.
3. Migrations run **before** the new code goes live, so write them to be backward compatible (add columns as nullable or with defaults; remove things in a later release).

## Running the container yourself
```powershell
docker build -t bloom-api backend
docker run --rm -e DATABASE_URL="<url>" bloom-api alembic upgrade head     # migrate once
docker run -p 8000:8000 -e DATABASE_URL="<url>" -e SECRET_KEY="<secret>" -e CORS_ORIGINS="<frontend url>" bloom-api
```
Locally against the compose Postgres: `docker compose --profile api up --build -d`.

## Rolling back
- **Code:** Vercel → project → Deployments → pick the previous good one → **Promote to Production**.
- **Database:** migrations only go forward by default. To undo the last one: `MIGRATION_DATABASE_URL=<direct url> poetry run alembic downgrade -1` (from `backend/`). Take a Neon branch or snapshot first if the data matters.

## Troubleshooting
| Symptom | Likely cause |
|---|---|
| Browser console: CORS error | `CORS_ORIGINS` doesn't exactly match the frontend origin (scheme, host, no trailing slash) |
| Frontend calls `localhost:8000` | `VITE_API_URL` wasn't set for the production build; set it and redeploy |
| First request after a quiet period is slow | Neon free compute auto-suspends; the first query wakes it (a second or two) |
| `prepared statement … does not exist` | pooled URL without the serverless settings; set `DB_SERVERLESS=1` (automatic on Vercel) |
| Google sign-in: `redirect_uri_mismatch` | `GOOGLE_REDIRECT_URI` isn't listed in the Google OAuth client |
| `/auth/google/login` returns 503 | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` not set |
