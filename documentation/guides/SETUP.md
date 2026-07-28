# Setup Guide

> **Current reality (2026-07):** Mock UI only. **No Supabase (or other user DB) is required.** Backend vendor for auth/prefs is **undecided**. Prefer `README.md` and `AGENTS.md`.

## Prerequisites

- Bun (`curl -fsSL https://bun.sh/install | bash`)
- Git
- Optional later: Redis (Upstash), Sentry, Kalshi, a user-store host — none of these are required to run the mock app

## Quick start

```bash
bun install
cp env.example .env.local   # optional — defaults work for mock UI
bun dev
```

Open http://localhost:3000.

### Environment

See `env.example`. Relevant today:

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATA_PROVIDER` | No | Reserved (`mock` default) |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | No | Error reporting |
| `NEXT_PUBLIC_APP_URL` | No | Absolute URLs |

There are **no** `NEXT_PUBLIC_SUPABASE_*` (or equivalent) vars in the active app path.

## Optional: draft user schema

`db/migrations/` holds early Postgres-style drafts (profiles, watchlist, bets, etc.). They reference Supabase `auth.users` and will need rewrites for another host. **Do not treat them as setup steps.** Details: `db/README.md`.

## Optional: Redis / Kalshi / live sports

Clients or stubs may exist under `lib/redis` and `lib/espn`, but they are **not** on the provider path. Wire them only when implementing a real `SportsDataProvider`.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Empty or odd stats | Expected — mock fixtures only |
| “Missing Supabase env” in old docs | Ignore; those guides were outdated |
| Typecheck / build warnings | `typescript.ignoreBuildErrors` is still enabled in `next.config.mjs` |

## Source of truth

1. `README.md` — product vision + honest current state  
2. `AGENTS.md` — principles and architecture decisions  
3. `devlog.md` — session notes  
