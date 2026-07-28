# Quick Start Guide

> **Current reality (2026-07):** The app runs on **mock data** only. There is **no required cloud user DB**. Early docs assumed Supabase; that is **not** a current product decision. Prefer `README.md` and `AGENTS.md`.

## What works today

- **Scores / game cards** — mock slate, dense UI
- **Team & player pages** — mock stats / pro panels
- **Search** — players + teams (mock)
- **Profile prefs** — browser `localStorage`
- **Bets** — parked / not primary nav

## What is not wired

- Auth / login / multi-user accounts
- Real ESPN (or other) sports feeds
- Product API routes (only Sentry example exists)
- Redis caching on the live path
- A chosen user-store vendor

## Getting started

```bash
bun install
bun dev
# http://localhost:3000
```

Optional env vars are in `env.example` (Sentry, app URL, future `DATA_PROVIDER`). **No `SUPABASE_*` or user-DB keys are required.**

## Draft SQL (optional, later)

Historical table shapes live under `db/migrations/`. They were written for Supabase-style `auth.users` + RLS. Only use them after you pick a host and adapt the SQL. See `db/README.md`.

## Architecture seam

All screens should read sports data through `SportsDataProvider` (`lib/data/provider.ts`). Today `getProvider()` always returns `mockProvider`.
