-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Fix scheduled_date column issue
-- The games table might have been created with a different column name
-- This migration ensures the column exists and indexes work

-- Check if we need to rename or add the column
DO $$ 
BEGIN
  -- Check if 'date' column exists and 'scheduled_date' doesn't
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'date'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'scheduled_date'
  ) THEN
    -- Rename 'date' to 'scheduled_date'
    ALTER TABLE games RENAME COLUMN date TO scheduled_date;
  END IF;
  
  -- If neither exists, add scheduled_date
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'scheduled_date'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'games' AND column_name = 'date'
  ) THEN
    ALTER TABLE games ADD COLUMN scheduled_date TIMESTAMPTZ NOT NULL DEFAULT NOW();
  END IF;
END $$;

-- Now create the index (will work regardless of which path we took above)
DROP INDEX IF EXISTS idx_games_league_date;
CREATE INDEX IF NOT EXISTS idx_games_league_date ON games(league, scheduled_date);

