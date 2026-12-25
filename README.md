# Growlog — Momentum OS

[![CI](https://github.com/VENKATRAM2005/Growlog/actions/workflows/ci.yml/badge.svg)](https://github.com/VENKATRAM2005/Growlog/actions)
![Tests](https://img.shields.io/badge/tests-24_passed-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

**[Live Demo](https://growlog-taupe.vercel.app)**

![Growlog Preview](docs/screenshots/landing.png)

Growlog is a task and productivity tracker. It supports account registration and login, task capture and completion, weekly/monthly/dashboard analytics, a completion heatmap, repository settings, and generated per-user logs. Optional GitHub pushes are disabled by default.

## Architecture

```text
frontend/  Next.js 15 App Router, React 19, TypeScript, TanStack Query
backend/   FastAPI, SQLAlchemy, Pydantic, Alembic
database   PostgreSQL for Compose and hosted use; SQLite for local development and tests
```

The frontend calls the versioned API under `/api/v1`. The backend owns authentication, task and analytics endpoints, repository profile settings, and log generation. Generated logs are stored under `backend/user_repos/<username>/logs/`; each user has separate files.

## Requirements

- Python 3.11
- Node.js 22 and npm
- Docker Compose only if you want the local PostgreSQL or all-in-one Compose setup

## Local development

From the repository root, create the backend environment and local configuration:

```powershell
py -3.11 -m venv backend/venv
.\backend\venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
Copy-Item backend/.env.example backend/.env
```

The backend example uses a separate local SQLite file at `backend/growlog_dev.db`, so the setup does not reuse existing database files. Its JWT value is for local development only. Then apply migrations and start the API:

```powershell
python -m alembic -c backend/alembic.ini upgrade head
python -m uvicorn backend.main:app --reload
```

The API listens on `http://127.0.0.1:8000`. `GET /health` checks process health and `GET /ready` checks database connectivity.

In another terminal, configure and start the frontend:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
Set-Location frontend
npm ci
npm run dev
```

The frontend listens on `http://localhost:3000`. `NEXT_PUBLIC_API_BASE_URL` must include `/api/v1`; it is public and is embedded in the browser bundle during the build. Set `NEXT_PUBLIC_GIT_SYNC_ENABLED=true` only when the backend's `GROWLOG_ENABLE_GIT_PUSH` is also enabled.

To run the local PostgreSQL/Compose stack instead, set up the local values in the root `docker-compose.yml` and run:

```powershell
docker compose up --build
```

The Compose database password is development-only. Never reuse it in a hosted environment.

## Configuration

Backend settings live in the ignored `backend/.env` file for local runs. Frontend settings live in the ignored `frontend/.env.local` file. Safe templates are tracked as `backend/.env.example` and `frontend/.env.example`.

Backend variables:

| Variable | Purpose |
| --- | --- |
| `GROWLOG_ENV` | Use `production` for hosted service configuration. |
| `GROWLOG_DATABASE_URL` | SQLAlchemy PostgreSQL or SQLite URL. Required. |
| `GROWLOG_JWT_SECRET` | Signing secret. Required in production; generate a unique random value. |
| `GROWLOG_JWT_ALGORITHM` | JWT algorithm; current default is `HS256`. |
| `GROWLOG_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime. |
| `GROWLOG_CORS_ORIGINS` | Comma-separated exact browser origins. |
| `GROWLOG_LOG_LEVEL` | Python logging level. |
| `GROWLOG_ENABLE_GIT_PUSH` | Set to `true` only after configuring Git credentials and log persistence. |

Generate a secret locally with:

```powershell
py -3.11 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Do not put production values in either example file, source control, or build arguments.

## API endpoints

All application endpoints below are prefixed with `/api/v1`:

- `POST /register` and `POST /login`
- `GET /user/me` and `POST /set-repo`
- `POST /tasks/create`, `GET /tasks/pending`, `GET /tasks/completed`, `PUT /tasks/complete/{task_id}`
- `GET /analytics/weekly`, `/analytics/monthly`, `/analytics/heatmap`, and `/analytics/dashboard`

## Checks and tests

Install backend test and lint tools from the repository root:

```powershell
python -m pip install -r backend/requirements-dev.txt
python -m ruff check backend
python -m pytest -q backend/tests
```

Frontend checks:

```powershell
Set-Location frontend
npm ci
npm run lint
npm run typecheck
npm run build
```

GitHub Actions runs backend Ruff/tests, frontend lint/typecheck/build, and Docker image builds. The backend image build context is the repository root; the frontend image build context is `frontend/`.

## Hosted deployment preparation

The repository includes a Render Blueprint at [`render.yaml`](render.yaml). It configures a Python 3.11 web service using the repository root, installs `backend/requirements.txt`, runs Alembic migrations at startup, listens on Render's `$PORT`, and uses `/ready` for health checks. It does not create or contain a database or secret.

1. Create a Neon PostgreSQL project and database. Copy its direct connection URL into Render as `GROWLOG_DATABASE_URL`; use the Neon URL with TLS enabled (`sslmode=require`). The backend runs Alembic at startup, so use the direct Neon connection URL for this service. Keep the URL private.
2. Create the Vercel project from this repository with **Root Directory** set to `frontend`. Deploy once to establish the frontend's production domain.
3. Create the Render Blueprint from the repository root. Supply the Neon URL and the exact Vercel origin (for example, `https://your-project.vercel.app`) when prompted for `sync: false` values. Render generates `GROWLOG_JWT_SECRET`; keep `GROWLOG_ENABLE_GIT_PUSH=false` unless Git credentials and durable log storage have been deliberately configured.
4. After Render provides the backend URL, set Vercel's `NEXT_PUBLIC_API_BASE_URL` to `https://your-api.onrender.com/api/v1` for Production and Preview as appropriate. Set `NEXT_PUBLIC_GIT_SYNC_ENABLED=false`. Redeploy Vercel after changing this public variable because Next.js embeds it at build time.
5. Verify `https://your-api.onrender.com/health` and `/ready`, then verify frontend login and task flows.

Free plans are useful for a hobby deployment or release preview, not a production availability or durability guarantee. Render Free web services spin down after idle time and have ephemeral filesystems; Neon Free has monthly compute, storage, and transfer quotas and scales compute to zero. The generated log files are local to the backend filesystem, and Git pushing is disabled by default. Review current plan limits before launch: [Render Free instances](https://render.com/docs/free), [Neon plans](https://neon.com/docs/introduction/plans), and [Neon secure connections](https://neon.com/docs/connect/connect-securely).

Vercel needs only the frontend project and public API URL. Do not add the database URL or JWT secret to Vercel. Next.js public variables are visible to browser users; use them only for non-secret settings. See [Vercel environment variables](https://vercel.com/docs/environment-variables).

The exact deployment commands are provider-specific after the project and services exist. No deployment is performed by this repository's CI workflow.

## Generated files and secrets

Git ignores local `.env` files (except the two safe examples), SQLite files, virtual environments, pytest/Ruff caches, frontend dependencies/build output, Vercel project metadata, and generated user logs. Docker contexts exclude environment files, local databases, local logs, user repositories, and dependency/build directories.

## License

Growlog is licensed under the MIT License. See [LICENSE](LICENSE).

