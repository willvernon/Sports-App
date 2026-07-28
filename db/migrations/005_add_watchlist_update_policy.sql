-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Add UPDATE policy for user_watchlist to support upsert operations
-- This allows the auto-star feature to work properly

DROP POLICY IF EXISTS "Users can update own watchlist" ON user_watchlist;

CREATE POLICY "Users can update own watchlist"
  ON user_watchlist FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

