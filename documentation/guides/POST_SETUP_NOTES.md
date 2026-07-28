# Post-Setup Notes

> **2026-07:** Mock-data MVP. **User DB/auth vendor is undecided.** Supabase is no longer assumed. Prefer `README.md` / `AGENTS.md`.

## Build notes

`next.config.mjs` still has `typescript.ignoreBuildErrors: true` so builds do not depend on generated database types. When a real store exists:

1. Generate types with that host’s tooling into something like `lib/types/database.types.ts`
2. Set `ignoreBuildErrors` to `false`
3. Run `bun run type-check` and fix issues

## Environment

For local mock UI, `env.example` is enough. No cloud user-DB keys are required.

Optional later (not product decisions yet): Redis, Kalshi, Sentry, a user-store host.

## Draft schema

Historical SQL: `db/migrations/`. Written against Supabase-style `auth.users` + RLS. See `db/README.md` before applying anywhere.

## Verify the app

```bash
bun install
bun dev
bun run build
```

Drive the UI at mobile and desktop widths (see README). Do not expect real scores, auth, or multi-device prefs.

## Links

- Product state: `README.md`
- Agent rules: `AGENTS.md`
- Session log: `devlog.md`
