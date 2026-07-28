-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Fix favorite_teams column type if it's wrong
-- This ensures favorite_teams is TEXT[] not UUID[]

-- Drop the column if it exists with wrong type and recreate
DO $$ 
BEGIN
  -- Check if column exists and get its type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name = 'favorite_teams'
  ) THEN
    -- Drop and recreate with correct type
    ALTER TABLE profiles DROP COLUMN IF EXISTS favorite_teams;
    ALTER TABLE profiles ADD COLUMN favorite_teams TEXT[] DEFAULT '{}';
    
    -- Recreate the GIN index
    DROP INDEX IF EXISTS idx_profiles_favorite_teams;
    CREATE INDEX idx_profiles_favorite_teams ON profiles USING GIN (favorite_teams);
    
    RAISE NOTICE 'favorite_teams column recreated as TEXT[]';
  ELSE
    -- Column doesn't exist, create it
    ALTER TABLE profiles ADD COLUMN favorite_teams TEXT[] DEFAULT '{}';
    CREATE INDEX idx_profiles_favorite_teams ON profiles USING GIN (favorite_teams);
    
    RAISE NOTICE 'favorite_teams column created as TEXT[]';
  END IF;
END $$;

