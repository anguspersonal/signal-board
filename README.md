# Signal Board (StartIn)

A multi-tenant startup evaluation and threaded discussion platform built with **Next.js (App Router)**, **TypeScript**, **Supabase (PostgreSQL + Auth + RLS)**, **Tailwind CSS**, **Jest**, and **Playwright**.

> Built by [Angus Hally](https://www.angushally.com) to power structured startup evaluation, dealflow visibility, and networked discovery across trusted advisors, scouts, and collaborators.

---

## Core Capabilities

- **Multi-Tenant Workspace & Public Feed** (`/startups`, `/dashboard`, `/feed`, `/network`) — Browse public startups with creator attribution, manage private dashboards, and track networked activity.
- **Six-Dimensional Evaluation Framework** — Structured 1–5 scoring across:
  - Market & Demand
  - Solution & Execution
  - Team & Founders
  - Business-Model Viability
  - Validation & Traction
  - Environment & Runway
- **Threaded Discussions** — Reddit-style nested comment threads per startup with depth limits, optimistic updates, and profile attribution (see [`docs/COMMENTS.md`](docs/COMMENTS.md)).
- **Signal Interest & Profiles** — Express interest in startups logged to your dashboard and manage collaborator profiles (see [`docs/PROFILE_FEATURES.md`](docs/PROFILE_FEATURES.md)).
- **Row-Level Security (RLS)** — Database-enforced multi-tenant authorization via Supabase PostgreSQL migrations (`supabase/migrations/`).

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript 5) |
| **UI & Styling** | Tailwind CSS, Radix UI primitives, Recharts, Lucide icons |
| **Backend & Data** | Supabase (PostgreSQL, Auth, Row-Level Security, Storage) |
| **Testing** | Jest + React Testing Library (unit), Playwright + axe-core (E2E & accessibility) |
| **Deployment** | Vercel + Supabase (see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)) |

### Repository Layout

```text
src/
  app/          # Next.js App Router pages (startups, dashboard, feed, network, profile, settings, auth)
  components/   # Modular UI primitives, startup cards, charts, and threaded comment components
  lib/          # Supabase clients (SSR + browser), domain helpers, and comment tree utilities
supabase/
  migrations/   # PostgreSQL DDL, indexes, foreign-key hygiene, and threaded comments schema
tests/          # Playwright E2E and accessibility smoke tests
docs/           # Deployment, development, comment threading, and component guides
```

---

## Local Development

### Prerequisites

- **Node.js 22.x** (`.nvmrc` included)
- A Supabase project with the schema migrations from `supabase/migrations/` applied

### Setup

```bash
nvm use 22
git clone https://github.com/anguspersonal/signal-board.git
cd signal-board
npm ci
```

Create `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Optional logging toggles (errors are always logged)
NEXT_PUBLIC_DEBUG=false
NEXT_PUBLIC_VERBOSE=false
```

### Common Commands

```bash
npm run dev          # Start local Next.js dev server
npm run lint         # Run ESLint across src/
npm run type-check   # Run TypeScript compiler check (tsc --noEmit)
npm test             # Run lint, type-check, and Jest unit tests
npm run test:e2e     # Run Playwright E2E & accessibility tests
npm run build        # Production build
```

---

## License & Ownership

This repository is proprietary and maintained publicly for evaluation, transparency, and portfolio purposes only. See [`LICENSE`](LICENSE) for full terms.

All rights reserved © 2025 Angus Hally. For inquiries, contact `hello@angushally.com`.
