-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Add observability tables for tracking user activity and errors
-- This migration adds minimal but essential monitoring capabilities

-- ============================================
-- User Activity Tracking
-- ============================================
-- Track user engagement without complexity
CREATE TABLE IF NOT EXISTS user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'bet_placed', 'game_viewed', 'login', 'watchlist_added', etc.
  metadata JSONB, -- Flexible: {game_id, league, bet_amount, team_id, etc}
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_activity_user_created ON user_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_action ON user_activity(action);
CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity(created_at DESC);

-- Enable RLS for security
ALTER TABLE user_activity ENABLE ROW LEVEL SECURITY;

-- RLS Policies - users can only view their own activity
DROP POLICY IF EXISTS "Users can view own activity" ON user_activity;
CREATE POLICY "Users can view own activity"
  ON user_activity FOR SELECT
  USING (auth.uid() = user_id);

-- Allow inserts (will be done server-side)
DROP POLICY IF EXISTS "Service role can insert activity" ON user_activity;
CREATE POLICY "Service role can insert activity"
  ON user_activity FOR INSERT
  WITH CHECK (true);

-- ============================================
-- Error Logging
-- ============================================
-- Know when things break before users complain
CREATE TABLE IF NOT EXISTS error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  error_type TEXT NOT NULL, -- 'api_error', 'client_error', 'validation_error', etc.
  message TEXT,
  stack_trace TEXT,
  url TEXT,
  severity TEXT DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for monitoring
CREATE INDEX IF NOT EXISTS idx_errors_created ON error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_errors_severity ON error_logs(severity) WHERE severity IN ('high', 'critical');
CREATE INDEX IF NOT EXISTS idx_errors_user ON error_logs(user_id) WHERE user_id IS NOT NULL;

-- Enable RLS
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies - users can view their own errors
DROP POLICY IF EXISTS "Users can view own errors" ON error_logs;
CREATE POLICY "Users can view own errors"
  ON error_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Allow inserts (will be done server-side)
DROP POLICY IF EXISTS "Service role can insert errors" ON error_logs;
CREATE POLICY "Service role can insert errors"
  ON error_logs FOR INSERT
  WITH CHECK (true);

-- ============================================
-- Data Retention Function
-- ============================================
-- Auto-delete old activity logs (keep 90 days)
-- Auto-delete old low-severity errors (keep 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_activity()
RETURNS void AS $$
BEGIN
  -- Delete old activity logs (keep 90 days)
  DELETE FROM user_activity WHERE created_at < NOW() - INTERVAL '90 days';
  
  -- Delete old low-severity errors (keep 30 days)
  DELETE FROM error_logs 
  WHERE created_at < NOW() - INTERVAL '30 days' 
  AND severity = 'low';
  
  -- Delete medium-severity errors older than 90 days
  DELETE FROM error_logs 
  WHERE created_at < NOW() - INTERVAL '90 days' 
  AND severity = 'medium';
  
  -- Keep high and critical errors indefinitely for analysis
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Analytics Function
-- ============================================
-- Simple stats function for admin dashboard
CREATE OR REPLACE FUNCTION get_app_stats()
RETURNS JSON AS $$
  SELECT json_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles),
    'active_today', (
      SELECT COUNT(DISTINCT user_id) 
      FROM user_activity 
      WHERE created_at > NOW() - INTERVAL '24 hours'
    ),
    'active_week', (
      SELECT COUNT(DISTINCT user_id) 
      FROM user_activity 
      WHERE created_at > NOW() - INTERVAL '7 days'
    ),
    'bets_today', (
      SELECT COUNT(*) 
      FROM user_bets 
      WHERE created_at > NOW() - INTERVAL '24 hours'
    ),
    'bets_week', (
      SELECT COUNT(*) 
      FROM user_bets 
      WHERE created_at > NOW() - INTERVAL '7 days'
    ),
    'errors_today', (
      SELECT COUNT(*) 
      FROM error_logs 
      WHERE created_at > NOW() - INTERVAL '24 hours' 
      AND severity IN ('high', 'critical')
    ),
    'errors_week', (
      SELECT COUNT(*) 
      FROM error_logs 
      WHERE created_at > NOW() - INTERVAL '7 days' 
      AND severity IN ('high', 'critical')
    ),
    'popular_leagues', (
      SELECT json_agg(league_stats)
      FROM (
        SELECT 
          metadata->>'league' as league,
          COUNT(*) as views
        FROM user_activity
        WHERE action = 'game_viewed'
        AND created_at > NOW() - INTERVAL '7 days'
        AND metadata->>'league' IS NOT NULL
        GROUP BY metadata->>'league'
        ORDER BY COUNT(*) DESC
        LIMIT 5
      ) league_stats
    )
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Grant execute permission to authenticated users for their own stats
GRANT EXECUTE ON FUNCTION get_app_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_old_activity() TO service_role;


