# Urgent Fixes Applied

> **Outdated assumptions:** Early docs treated Supabase as required. The app is mock-data-only today; **user DB/auth vendor is undecided**. Draft SQL: `db/migrations/`. Prefer README + AGENTS.md as source of truth.


## Issues Found

1. **UUID Error**: Database had `favorite_teams` column with wrong type (UUID[] instead of TEXT[])
2. **Missing Teams**: Old cached data only had teams from today's games
3. **Incomplete Data**: Not using ESPN's comprehensive teams endpoint

## Fixes Applied

### 1. Database Schema Fix

**File**: `db/migrations/003_fix_favorite_teams_type.sql`

Run this migration in SQL editor (when a store is chosen):

```sql
-- This will drop and recreate the favorite_teams column with correct type
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles'
    AND column_name = 'favorite_teams'
  ) THEN
    ALTER TABLE profiles DROP COLUMN IF EXISTS favorite_teams;
    ALTER TABLE profiles ADD COLUMN favorite_teams TEXT[] DEFAULT '{}';
    DROP INDEX IF EXISTS idx_profiles_favorite_teams;
    CREATE INDEX idx_profiles_favorite_teams ON profiles USING GIN (favorite_teams);
    RAISE NOTICE 'favorite_teams column recreated as TEXT[]';
  ELSE
    ALTER TABLE profiles ADD COLUMN favorite_teams TEXT[] DEFAULT '{}';
    CREATE INDEX idx_profiles_favorite_teams ON profiles USING GIN (favorite_teams);
    RAISE NOTICE 'favorite_teams column created as TEXT[]';
  END IF;
END $$;
```

**⚠️ WARNING**: This will clear existing favorite teams data. If you need to preserve it, export first.

### 2. Teams API Improvements

**Files Modified**:

- `lib/espn/client.ts` - Added `getTeams()` method to use ESPN's teams endpoint
- `app/api/teams/route.ts` - Now uses direct teams endpoint, changed cache key to `teams:v2:*`

**Benefits**:

- Gets ALL teams for each league (not just those with scheduled games)
- More reliable and faster
- NFL: ~32 teams
- NBA: ~30 teams
- CFB: ~130 teams
- CBB: ~350+ teams

### 3. Cache Key Update

Changed from `teams:all` to `teams:v2:all` to force fresh fetch and bypass old cached data.

## Immediate Steps

### Step 1: Run the Migration

```bash
# Go to database dashboard (when a store is chosen) → SQL Editor
# Copy and paste the contents of:
# db/migrations/003_fix_favorite_teams_type.sql
# Click "Run"
```

### Step 2: Clear Redis Cache (Optional but Recommended)

If you have access to Upstash console:

```
# Delete keys matching: teams:*
```

Or wait for cache to expire (7 days), or restart the app to force new fetch.

### Step 3: Test

1. Refresh the app
2. Go to Profile → Favorite Teams
3. Should now see teams from all leagues:
   - NFL: All 32 teams
   - NBA: All 30 teams
   - CFB: 130+ D1 teams
   - CBB: 350+ D1 teams
4. Select teams and save
5. Should save without UUID error

## Verification

### Check Database Type

```sql
-- In SQL editor (when a store is chosen)
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'profiles' AND column_name = 'favorite_teams';
```

**Expected Output**:

```
column_name     | data_type | udt_name
favorite_teams  | ARRAY     | _text
```

### Check Teams API

```bash
# In browser console
fetch('/api/teams').then(r => r.json()).then(d => {
  console.log('Total teams:', d.teams.length);
  console.log('By league:', {
    NFL: d.teams.filter(t => t.league === 'NFL').length,
    NBA: d.teams.filter(t => t.league === 'NBA').length,
    CFB: d.teams.filter(t => t.league === 'CFB').length,
    CBB: d.teams.filter(t => t.league === 'CBB').length,
  });
});
```

**Expected Output**:

```
Total teams: 500+
By league: { NFL: 32, NBA: 30, CFB: 130+, CBB: 350+ }
```

### Test Profile Save

```bash
# In browser console (after selecting teams)
# Check network tab for /api/profile PATCH request
# Should return 200 OK with updated profile
```

## Troubleshooting

### Still Getting UUID Error

1. Verify migration ran successfully
2. Check column type in database
3. May need to manually drop and recreate table

```sql
-- Nuclear option - only if above doesn't work
DROP TABLE IF EXISTS profiles CASCADE;
-- Then run migrations 001, 002, 003 in order
```

### Still Missing Teams

1. Check server logs for ESPN API errors
2. Verify cache key changed to `teams:v2:*`
3. Try clearing Redis cache manually
4. Check network tab - should see 200 response with large payload

### Teams Loading Slowly

First load will take 5-10 seconds as it fetches from ESPN API. Subsequent loads will be instant (cached for 7 days).

## Summary

- ✅ Fixed database schema (TEXT[] not UUID[])
- ✅ Using ESPN's comprehensive teams endpoint
- ✅ New cache key to bypass old data
- ✅ All D1 teams now available (500+ total)
- ✅ Profile saves should work correctly
