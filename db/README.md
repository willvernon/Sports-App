# Draft SQL schema (historical)

These migrations were written when the project assumed **Supabase** (Postgres + `auth.users` + RLS).

**That is not a current product decision.** User auth and multi-device storage are undecided. Keep this SQL only as a reference for table shapes (profiles, watchlist, bets, games metadata) if/when a store is chosen.

Do not treat paths, env vars (`NEXT_PUBLIC_SUPABASE_*`), or Supabase CLI as required setup.

Some statements (`REFERENCES auth.users`, Supabase-style triggers) will need rewrites for a non-Supabase host.
