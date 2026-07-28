# Testing Guide - Favorite Teams Feature

> **2026-07:** Prefs/favorites are **localStorage / mock** today. SQL steps below are **optional drafts** only if you later adopt `db/migrations/` on a chosen host. Supabase is **not** required.

## Quick Start

### 1. First Time Setup

If you haven't run the migrations yet:

```bash
# Navigate to database dashboard (when a store is chosen) → SQL Editor
# Run the migrations in order:
# 1. db/migrations/001_initial_schema.sql
# 2. db/migrations/002_add_profile_preferences.sql
```

### 2. Test Favorite Teams Selection

1. **Start the app:**

   ```bash
   bun run dev
   ```

2. **Navigate to Profile:**
   - Click on the Profile tab (bottom navigation)
   - Click "Favorite Teams"

3. **Select Teams:**
   - You should now see teams from all 4 leagues (NFL, NBA, CFB, CBB)
   - Use the search bar to find specific teams
   - Filter by league using the tabs
   - Select 2-3 teams from different leagues
   - Click "Save"

4. **Verify Save:**
   - Check that the count updates on the profile page
   - Open browser DevTools → Console
   - Look for log: "Profile updated successfully"
   - Look for log: "Watchlist synced"

### 3. Test My Teams Tab

1. **Navigate to Scores:**
   - Click on the Scores tab
   - Select "My Teams" tab at the top

2. **Verify Filtering:**
   - Should only show games with your favorite teams
   - If no games today, try changing the date
   - Each game card should have at least one of your favorite teams

3. **Test Different Dates:**
   - Use the date carousel to browse different days
   - My Teams filter should work across all dates

### 4. Test Watching Tab

1. **Check Auto-Added Games:**
   - Click on "Watching" tab
   - Should see your favorite team games automatically added
   - These are games from the next 7 days

2. **Manual Add/Remove:**
   - Go back to "All Games" tab
   - Click the star icon on any game
   - Game should appear in "Watching" tab
   - Click star again to remove

### 5. Test Persistence

1. **Sign Out and Back In:**

   ```
   Profile → Sign Out → Login again
   ```

2. **Verify:**
   - Favorite teams should still be selected
   - My Teams tab should still work
   - Watching tab should still have games

### 6. Test Watchlist Sync

1. **Change Favorite Teams:**
   - Go to Profile → Favorite Teams
   - Add or remove teams
   - Save changes

2. **Check Watching Tab:**
   - New favorite team games should be added
   - Removed team games stay (manual removal required)

## Troubleshooting

### Issue: No teams showing in selection

**Check:**

```bash
# In browser console
fetch('/api/teams').then(r => r.json()).then(console.log)
```

**Expected:** Array of teams with all 4 leagues

**If empty:**

- Teams API may still be fetching (takes ~15 seconds first time)
- Check network tab for errors
- Check server logs for ESPN API errors

### Issue: Favorite teams not saving

**Check:**

1. Browser DevTools → Console
2. Look for "Profile update error" logs
3. Check Network tab → /api/profile PATCH request
4. Verify response is 200 OK

**Common causes:**

- Not authenticated (401 error)
- the user store (vendor undecided) RLS policy issue
- Migration not run

**Fix:**

```sql
-- In SQL editor (when a store is chosen), verify policies exist:
SELECT * FROM pg_policies WHERE tablename = 'profiles';
```

### Issue: My Teams tab shows all games

**Check:**

1. Console logs should show: "Filtered to X games for Y favorite teams"
2. Network tab → /api/games?tab=teams
3. Verify response has filtered games

**Common causes:**

- Not authenticated
- Favorite teams array is empty
- Tab parameter not being passed

### Issue: Watchlist not syncing

**Check:**

1. Console should show: "Watchlist synced: {added: X, total: Y}"
2. Network tab → /api/watchlist/sync POST request
3. Check response status

**Common causes:**

- No games in next 7 days for favorite teams
- ESPN API rate limiting
- Duplicate games already in watchlist

## Database Verification

### Check Favorite Teams in Database

```sql
-- In SQL editor (when a store is chosen)
SELECT id, email, favorite_teams, updated_at
FROM profiles
WHERE id = auth.uid();
```

**Expected:** Array of team IDs

### Check Watchlist Entries

```sql
-- In SQL editor (when a store is chosen)
SELECT w.*, g.home_team_id, g.away_team_id
FROM user_watchlist w
LEFT JOIN games g ON w.game_id = g.id
WHERE w.user_id = auth.uid()
ORDER BY w.created_at DESC
LIMIT 10;
```

**Expected:** List of game IDs with team IDs

### Check Team Count

```sql
-- In SQL editor (when a store is chosen)
SELECT league, COUNT(*) as team_count
FROM teams
GROUP BY league
ORDER BY league;
```

**Expected:**

- NFL: ~32 teams
- NBA: ~30 teams
- CFB: 100+ teams
- CBB: 300+ teams

## Performance Testing

### Test Initial Team Load

```javascript
// In browser console
console.time("teams");
fetch("/api/teams")
  .then((r) => r.json())
  .then((data) => {
    console.timeEnd("teams");
    console.log(`Loaded ${data.teams.length} teams`);
  });
```

**Expected:**

- First load: ~15 seconds (fetching from ESPN)
- Cached: <100ms (from Redis)

### Test Games Filtering

```javascript
// In browser console
console.time("games-filter");
fetch("/api/games?league=NFL&date=2026-01-05&tab=teams")
  .then((r) => r.json())
  .then((data) => {
    console.timeEnd("games-filter");
    console.log(`Filtered to ${data.games.length} games`);
  });
```

**Expected:** <500ms

## Success Criteria

✅ All D1 teams visible in selection (300+ teams total)
✅ Favorite teams save to database
✅ Profile page shows correct count
✅ My Teams tab shows only favorite team games
✅ Watching tab includes auto-added favorite team games
✅ Changes persist across sessions
✅ Watchlist syncs when favorites change

## Support

If issues persist:

1. Check server logs: `bun run dev` output
2. Check browser console for errors
3. Verify environment variables are set
4. Ensure migrations have run successfully
5. Check database dashboard (when a store is chosen) for RLS policy errors
