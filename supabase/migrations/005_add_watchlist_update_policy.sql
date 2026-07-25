-- Add UPDATE policy for user_watchlist to support upsert operations
-- This allows the auto-star feature to work properly

DROP POLICY IF EXISTS "Users can update own watchlist" ON user_watchlist;

CREATE POLICY "Users can update own watchlist"
  ON user_watchlist FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

