-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Migration: Enhance bet schema for comprehensive bet tracking
-- Adds support for sportsbook tracking, parlay bets, and prop bets

-- Add new columns to user_bets table
ALTER TABLE user_bets
ADD COLUMN IF NOT EXISTS sportsbook TEXT,
ADD COLUMN IF NOT EXISTS parlay_bets JSONB,
ADD COLUMN IF NOT EXISTS prop_description TEXT,
ADD COLUMN IF NOT EXISTS prop_target TEXT,
ADD COLUMN IF NOT EXISTS prop_value DECIMAL;

-- Add comments for documentation
COMMENT ON COLUMN user_bets.sportsbook IS 'Optional: Which sportsbook the bet was placed with (e.g., DraftKings, FanDuel)';
COMMENT ON COLUMN user_bets.parlay_bets IS 'For parlay bets: Array of leg objects with bet_type, team_id, odds, line, game_id';
COMMENT ON COLUMN user_bets.prop_description IS 'For prop bets: Custom description of the prop (e.g., "Patrick Mahomes Over 2.5 TD Passes")';
COMMENT ON COLUMN user_bets.prop_target IS 'For prop bets: Player or team name the prop is about';
COMMENT ON COLUMN user_bets.prop_value IS 'For prop bets: Target value for the prop';

-- Create index on sportsbook for filtering
CREATE INDEX IF NOT EXISTS idx_user_bets_sportsbook ON user_bets(sportsbook) WHERE sportsbook IS NOT NULL;

-- Create index on bet_type for filtering
CREATE INDEX IF NOT EXISTS idx_user_bets_bet_type ON user_bets(bet_type);

-- Create index on status for filtering
CREATE INDEX IF NOT EXISTS idx_user_bets_status ON user_bets(status);

-- Update the updated_at timestamp trigger to include new columns
CREATE OR REPLACE FUNCTION update_user_bets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_bets_updated_at_trigger ON user_bets;
CREATE TRIGGER update_user_bets_updated_at_trigger
  BEFORE UPDATE ON user_bets
  FOR EACH ROW
  EXECUTE FUNCTION update_user_bets_updated_at();

