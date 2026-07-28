# Implementation Complete: Unified Multi-League Game Views + Timezone Fix

> **Outdated assumptions:** Early docs treated Supabase as required. The app is mock-data-only today; **user DB/auth vendor is undecided**. Draft SQL: `db/migrations/`. Prefer README + AGENTS.md as source of truth.


## Summary

Successfully implemented both features:

1. **Timezone Support** - Fixed the critical bug where dates were showing incorrectly
2. **Multi-League Views** - Unified "My Teams" and "Watching" tabs to show all leagues

## What Was Implemented

### 1. Timezone Support ✅

**Problem Fixed:** The app was using UTC time, causing "Today" to show as "Tomorrow" at 11:13 PM Eastern (4:13 AM UTC).

**Solution:**

- Added `timezone` column to profiles table (default: 'America/New_York')
- Created timezone-aware date utility functions in `lib/utils/date.ts`
- Updated all date handling throughout the app to use local timezone
- Added timezone selector in profile settings

**Files Modified:**

- `db/migrations/004_add_timezone_support.sql` - New migration
- `lib/utils/date.ts` - New utility file with timezone functions
- `lib/types/index.ts` - Added timezone to Profile type
- `app/scores/page.tsx` - Uses getLocalDate() for initial date
- `components/scores/DateCarousel.tsx` - Uses getLocalDate() for "today"
- `app/api/games/route.ts` - Timezone-aware date defaults
- `app/api/games/dates/route.ts` - Timezone-aware date generation
- `app/profile/page.tsx` - Added timezone selector with US timezones
- `lib/hooks/useGames.ts` - Passes timezone to API

### 2. Multi-League Views ✅

**Features:**

- "My Teams" and "Watching" tabs now show games from ALL leagues (NFL, NBA, CFB, CBB)
- Date range: Past 7 days + today + next 14 days
- Games sorted by date with elegant date separators
- League badges on each game card (color-coded)
- League tabs and date carousel hidden in multi-league mode

**Files Modified:**

- `app/api/games/route.ts` - Multi-league fetching for teams/watching tabs
- `components/scores/DateSeparator.tsx` - New component for date headers
- `components/scores/GameCard.tsx` - Added league badge support
- `app/scores/page.tsx` - Conditional rendering and date grouping

## Database Migration Required

**IMPORTANT:** You need to run the database migration to add the timezone column:

```bash
# adapt db/migrations for your host, then apply
```

Or manually apply the migration in your database dashboard (when a store is chosen):

```sql
-- Add timezone column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York';

-- Add comment to explain the column
COMMENT ON COLUMN profiles.timezone IS 'User preferred timezone in IANA format (e.g., America/New_York, America/Los_Angeles)';
```

## How It Works

### Timezone Handling

1. User can set their timezone in Profile settings
2. All date calculations use the user's timezone (defaults to America/New_York)
3. "Today" is calculated based on local time, not UTC
4. Date carousel and game filtering work correctly regardless of time zone

### Multi-League Mode

1. When user clicks "My Teams" or "Watching" tabs:
   - League tabs disappear
   - Date carousel disappears
   - API fetches games from all 4 leagues
   - Games are filtered by favorite teams or watchlist
   - Results span 22 days (7 past + today + 14 future)
2. Games are grouped by date with separator headers
3. Each game shows a colored league badge (NFL=blue, NBA=orange, CFB=purple, CBB=green)
4. Games are sorted chronologically

### API Behavior

- **"All Games" tab:** Single league, single date (original behavior)
- **"My Teams" tab:** All leagues, 22-day range, filtered by favorite teams
- **"Watching" tab:** All leagues, 22-day range, filtered by watchlist

## Testing Checklist

- [ ] Run database migration
- [ ] Test timezone selector in profile page
- [ ] Verify "Today" shows correct date at 11 PM in your timezone
- [ ] Test "My Teams" tab with favorite teams selected
- [ ] Test "Watching" tab with starred games
- [ ] Verify league badges appear in multi-league mode
- [ ] Verify date separators show correct labels (Today, Tomorrow, etc.)
- [ ] Test switching between "All Games" and multi-league tabs
- [ ] Verify league tabs/date carousel hide/show correctly

## Known Behavior

- Multi-league tabs may take slightly longer to load (fetching from multiple leagues)
- Games are cached per league/date for performance
- Empty states provide helpful messages for each tab type
- League badges use consistent colors across the app

## Future Enhancements

- Add loading skeleton for multi-league mode
- Consider pagination for large date ranges
- Add filter to show only live games
- Add "upcoming only" toggle for multi-league views
