-- HISTORICAL DRAFT: written for Supabase-style auth.users + RLS. User-store vendor is undecided; adapt before applying.
-- See db/README.md

-- Initial schema for Sports App V2
-- This migration creates all base tables

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  espn_id TEXT UNIQUE NOT NULL,
  league TEXT NOT NULL,
  name TEXT NOT NULL,
  abbreviation TEXT NOT NULL,
  display_name TEXT NOT NULL,
  logo_url TEXT,
  color TEXT,
  kalshi_ticker TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Games table
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  espn_id TEXT UNIQUE NOT NULL,
  league TEXT NOT NULL,
  home_team_id TEXT REFERENCES teams(id),
  away_team_id TEXT REFERENCES teams(id),
  scheduled_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  home_score INTEGER,
  away_score INTEGER,
  period TEXT,
  clock TEXT,
  possession TEXT,
  down INTEGER,
  distance INTEGER,
  venue_name TEXT,
  venue_city TEXT,
  broadcast TEXT,
  odds_home_ml DECIMAL,
  odds_away_ml DECIMAL,
  odds_spread DECIMAL,
  odds_total DECIMAL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Kalshi markets table
CREATE TABLE IF NOT EXISTS kalshi_markets (
  id TEXT PRIMARY KEY,
  game_id TEXT REFERENCES games(id),
  kalshi_ticker TEXT NOT NULL,
  market_type TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  yes_price DECIMAL NOT NULL,
  no_price DECIMAL NOT NULL,
  yes_bid DECIMAL,
  yes_ask DECIMAL,
  no_bid DECIMAL,
  no_ask DECIMAL,
  volume INTEGER,
  open_interest INTEGER,
  strike_value DECIMAL,
  expiration_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User bets table
CREATE TABLE IF NOT EXISTS user_bets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id TEXT REFERENCES games(id),
  bet_type TEXT NOT NULL,
  bet_side TEXT,
  team_id TEXT REFERENCES teams(id),
  amount DECIMAL NOT NULL,
  odds DECIMAL NOT NULL,
  line DECIMAL,
  description TEXT,
  kalshi_market_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  result_amount DECIMAL,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User watchlist table
CREATE TABLE IF NOT EXISTS user_watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, game_id)
);

-- Profiles table (basic version, extended in 002_add_profile_preferences.sql)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE user_bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_bets
DROP POLICY IF EXISTS "Users can view own bets" ON user_bets;
DROP POLICY IF EXISTS "Users can insert own bets" ON user_bets;
DROP POLICY IF EXISTS "Users can update own bets" ON user_bets;
DROP POLICY IF EXISTS "Users can delete own bets" ON user_bets;

CREATE POLICY "Users can view own bets"
  ON user_bets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bets"
  ON user_bets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bets"
  ON user_bets FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own bets"
  ON user_bets FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for user_watchlist
DROP POLICY IF EXISTS "Users can view own watchlist" ON user_watchlist;
DROP POLICY IF EXISTS "Users can insert own watchlist" ON user_watchlist;
DROP POLICY IF EXISTS "Users can delete own watchlist" ON user_watchlist;

CREATE POLICY "Users can view own watchlist"
  ON user_watchlist FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own watchlist"
  ON user_watchlist FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own watchlist"
  ON user_watchlist FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Indexes for performance
-- Note: idx_games_league_date is created in migration 006 after ensuring scheduled_date column exists
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_user_bets_user_id ON user_bets(user_id);
CREATE INDEX IF NOT EXISTS idx_user_bets_game_id ON user_bets(game_id);
CREATE INDEX IF NOT EXISTS idx_user_watchlist_user_id ON user_watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_user_watchlist_game_id ON user_watchlist(game_id);
CREATE INDEX IF NOT EXISTS idx_teams_league ON teams(league);
CREATE INDEX IF NOT EXISTS idx_kalshi_markets_game_id ON kalshi_markets(game_id);

-- Trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to tables
DROP TRIGGER IF EXISTS update_teams_updated_at ON teams;
CREATE TRIGGER update_teams_updated_at
  BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_games_updated_at ON games;
CREATE TRIGGER update_games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_kalshi_markets_updated_at ON kalshi_markets;
CREATE TRIGGER update_kalshi_markets_updated_at
  BEFORE UPDATE ON kalshi_markets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_bets_updated_at ON user_bets;
CREATE TRIGGER update_user_bets_updated_at
  BEFORE UPDATE ON user_bets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

