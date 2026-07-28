-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Add timezone support to profiles
-- This migration adds a timezone column to allow users to set their preferred timezone

-- Add timezone column to profiles table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'profiles' AND column_name = 'timezone') THEN
    ALTER TABLE profiles ADD COLUMN timezone TEXT DEFAULT 'America/New_York';
  END IF;
END $$;

-- Add comment to explain the column
COMMENT ON COLUMN profiles.timezone IS 'User preferred timezone in IANA format (e.g., America/New_York, America/Los_Angeles)';

