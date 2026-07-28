# Deployment Guide

Deploy the Next.js app to Vercel (or any Node host). **No user-database vendor is required** for the current mock-data UI.

> Early versions of this guide required Supabase. That assumption is **retired**. Auth / multi-user store is **undecided**.

## Prerequisites

1. Vercel account (or similar)
2. Optional: Sentry project
3. Optional later: Redis, Kalshi, user store — only when those features are wired

## Environment variables

Use `env.example` as the template. Typical production set:

```bash
# Optional observability
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_DSN=

# App
NEXT_PUBLIC_APP_URL=https://your-domain.com

# Future: sports data source (not used while mock-only)
# DATA_PROVIDER=mock
```

**Do not** require `NEXT_PUBLIC_SUPABASE_*` (or renamed user-DB keys) until a store is chosen and the app actually reads them.

## Deploy to Vercel

### CLI

```bash
bunx vercel
# set env vars in the Vercel project settings
bunx vercel --prod
```

### GitHub

1. Push the repo
2. Import on [vercel.com/new](https://vercel.com/new)
3. Add env vars
4. Deploy

Build command should match `package.json` (`bun run vercel-build` or `next build` as configured).

## Cron / background jobs

If `vercel.json` defines crons, they only matter once real sync routes exist. Today the product path is client → `mockProvider`; do not expect game-sync crons to populate live data.

## Checklist

- [ ] App builds (`bun run build`)
- [ ] Env vars set (Sentry/app URL as needed)
- [ ] Smoke-test scores / team / player on mock data
- [ ] **Not required:** user-DB migrations, RLS, auth providers

## When you add a user store later

1. Choose a host (open — not predetermined)
2. Adapt `db/migrations/` (remove Supabase-only `auth.users` hooks if needed)
3. Wire env vars and server clients
4. Add auth + access control tests

See `db/README.md` and `AGENTS.md` (app user data store — undecided).
