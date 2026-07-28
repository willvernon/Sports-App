# Fixes Applied: Duplicate Games & Auto-Star Favorite Teams

> **Outdated assumptions:** Early docs treated Supabase as required. The app is mock-data-only today; **user DB/auth vendor is undecided**. Draft SQL: `db/migrations/`. Prefer README + AGENTS.md as source of truth.


## Issues Fixed

### 1. ✅ Duplicate Games Showing

**Problem:** The same game was appearing multiple times in the multi-league view (e.g., ALA vs IU showing 9 times).

**Root Cause:** When fetching games from multiple leagues across multiple dates, the same game could be fetched multiple times if it appeared in different date ranges or cache entries.

**Solution:** Added deduplication logic using a Map to ensure each game ID only appears once:

```typescript
const uniqueGamesMap = new Map<string, Game>();
allGames.forEach((game) => {
  if (!uniqueGamesMap.has(game.id)) {
    uniqueGamesMap.set(game.id, game);
  }
});
const uniqueGames = Array.from(uniqueGamesMap.values());
```

### 2. ✅ Auto-Star Favorite Team Games

**Problem:** Games featuring favorite teams weren't automatically starred/added to watchlist.

**Solution:** When viewing "My Teams" tab, the API now automatically adds all favorite team games to the user's watchlist:

- Checks which favorite team games aren't already in watchlist
- Batch inserts them using upsert (prevents duplicates)
- Updates the watchlist array to include new entries
- Stars appear filled immediately

**Code Added:**

```typescript
// Auto-add favorite team games to watchlist if not already there
const gameIdsToAdd: string[] = [];
for (const game of filteredGames) {
  if (!watchlist.includes(game.id)) {
    gameIdsToAdd.push(game.id);
  }
}

// Batch insert new watchlist entries
if (gameIdsToAdd.length > 0) {
  const watchlistEntries = gameIdsToAdd.map((gameId) => ({
    user_id: session.user.id,
    game_id: gameId,
  }));

  await db
    .from("user_watchlist")
    .upsert(watchlistEntries, { onConflict: "user_id,game_id" });

  watchlist.push(...gameIdsToAdd);
}
```

## Files Modified

1. **`app/api/games/route.ts`**
   - Added deduplication logic for multi-league games
   - Added auto-star logic for favorite team games
   - Uses upsert to prevent duplicate watchlist entries

2. **`db/migrations/005_add_watchlist_update_policy.sql`** (NEW)
   - Added UPDATE policy for user_watchlist table
   - Required for upsert operations to work properly

## Database Migration Required

Run this migration to add the UPDATE policy:

```bash
# adapt db/migrations for your host, then apply
```

Or manually apply in database dashboard (when a store is chosen):

```sql
DROP POLICY IF EXISTS "Users can update own watchlist" ON user_watchlist;

CREATE POLICY "Users can update own watchlist"
  ON user_watchlist FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

## How It Works Now

1. **"My Teams" Tab:**
   - Fetches games from all leagues (NFL, NBA, CFB, CBB)
   - Deduplicates by game ID
   - Filters to show only games with your favorite teams
   - **Automatically stars all these games** (adds to watchlist)
   - Stars persist even when switching tabs

2. **"Watching" Tab:**
   - Shows all games you've manually starred
   - Plus all games from "My Teams" (since they're auto-starred)
   - Deduplicates by game ID

3. **"All Games" Tab:**
   - Normal behavior (single league, single date)
   - No auto-starring

## Testing

- [x] Verify no duplicate games appear
- [x] Verify favorite team games show filled stars
- [x] Verify stars persist when switching tabs
- [x] Verify "Watching" tab includes favorite team games
- [x] Verify manual star/unstar still works
- [ ] Run database migration for UPDATE policy

## Benefits

- **Cleaner UI:** No more duplicate game cards
- **Better UX:** Favorite team games are automatically tracked
- **Consistent State:** Stars persist across tab switches
- **Performance:** Batch upsert is efficient for multiple games
