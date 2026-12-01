# Signal Board (StartIn)

A multi-tenant startup evaluation and threaded discussion platform built with **FastAPI**, **Jinja2**, **HTMX**, **Tailwind CSS**, and **Supabase (PostgreSQL + Auth + RLS + Storage)**, deployed as a Python ASGI app on **Vercel**.

---

## Core Capabilities

- **Multi-Tenant Workspace & Public Feed** (`/startups`, `/dashboard`, `/feed`, `/network`): Browse public startups with creator attribution, manage private dashboards, and track networked activity.
- **Six-Dimensional Evaluation Framework**: Structured 1 to 5 scoring across Market & Demand, Solution & Execution, Team & Founders, Business-Model Viability, Validation & Traction, and Environment & Runway.
- **Threaded Discussions**: Reddit-style nested comment threads per startup with depth limits, `top`/`new`/`old` sorting, voting (`apply_comment_vote`), and soft deletion.
- **Signal Interest & Profiles**: Save or express interest in startups logged to your dashboard and manage collaborator profiles and avatars.
- **Row-Level Security (RLS)**: Every PostgREST call forwards the signed-in user's Supabase JWT so existing Postgres RLS policies (`supabase/migrations/`) remain the source of truth.

---

## Repository Layout

```text
api/
  index.py               # Vercel Python ASGI entrypoint
signal_board/
  config.py              # Settings (reads SUPABASE_* or NEXT_PUBLIC_SUPABASE_*)
  constants.py           # Six-dimensional framework and startup statuses
  main.py                # FastAPI app factory, static mount, /healthz
  middleware.py          # Supabase cookie session refresh and route guards
  models.py              # Pydantic domain models
  supabase_client.py     # Async httpx client for GoTrue, PostgREST, and Storage
  services/              # Startups, ratings, comments, engagements, profile, network, feed
  routers/               # Auth, startups (+ HTMX partials), dashboard, feed, network, profile, settings
  templates/             # Jinja2 pages and HTMX partials
  static/                # Design system CSS tokens (light/dark)
supabase/
  migrations/            # Existing PostgreSQL schema, indexes, and RLS policies
tests_py/                # pytest unit and integration suite with mock Supabase transport
```

---

## Local Development

### Prerequisites

- Python 3.11+
- A Supabase project with the schema migrations from `supabase/migrations/` applied

### Setup

```bash
python3.11 -m venv .venv
.venv/bin/pip install -e ".[dev]"
cp .env.example .env.local
```

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` names) in `.env.local`.

### Commands

```bash
.venv/bin/uvicorn signal_board.main:app --reload   # Local dev server (http://127.0.0.1:8000)
.venv/bin/pytest -v                                # Run test suite
.venv/bin/ruff check api signal_board tests_py     # Lint Python code
```

---

## Deploying to Vercel

`vercel.json` routes all requests to `api/index.py` (Vercel's Python ASGI runtime) and installs dependencies from `requirements.txt`. Existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` environment variables on Vercel work without renaming.
