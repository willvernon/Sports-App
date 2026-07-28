# Profile & User Preferences Feature

## Overview

The profile feature allows users to manage their account settings and preferences, including:

- Viewing account information
- Managing favorite teams
- Configuring notifications (coming soon)
- Kalshi API integration (coming soon)

## Files Created/Modified

### API Routes

1. **`/app/api/profile/route.ts`**
   - `GET /api/profile` - Fetch user profile (creates if doesn't exist)
   - `PATCH /api/profile` - Update profile preferences
   - Supports updating: `favorite_teams`, `kalshi_api_key`

2. **`/app/api/teams/route.ts`**
   - `GET /api/teams` - Fetch all available teams from ESPN
   - Optional `league` query param to filter by league
   - Cached for 7 days for performance

### Components

1. **`/components/profile/FavoriteTeamsSheet.tsx`**
   - Modal sheet for selecting favorite teams
   - Search functionality
   - Filter by league (NFL, NBA, CFB, CBB)
   - Shows team logos and names
   - Multi-select with visual feedback

### Hooks

1. **`/lib/hooks/useProfile.ts`**
   - React hook for profile data management
   - Auto-fetches profile on mount
   - Subscribes to auth state changes
   - Provides methods:
     - `updateProfile(updates)` - Update any profile field
     - `updateFavoriteTeams(teamIds)` - Update favorite teams
     - `updateKalshiApiKey(apiKey)` - Update Kalshi API key
     - `refetch()` - Manually refetch profile

### Pages

1. **`/app/profile/page.tsx`** (Updated)
   - Displays user email
   - Shows favorite teams count
   - Interactive settings cards
   - Sign out functionality
   - Opens FavoriteTeamsSheet modal

### Database

1. **`/db/migrations/002_add_profile_preferences.sql`**
   - Ensures profiles table exists with correct schema
   - Adds `favorite_teams` (TEXT[]) and `kalshi_api_key` columns
   - Creates RLS policies for security
   - Auto-creates profile on user signup (trigger)
   - Adds indexes for performance

## Database Schema

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  favorite_teams TEXT[] DEFAULT '{}',
  kalshi_api_key TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### RLS Policies

- Users can only view their own profile
- Users can only update their own profile
- Profile auto-created on signup

## Usage

### In Components

```typescript
import { useProfile } from "@/lib/hooks/useProfile";

function MyComponent() {
  const { profile, loading, updateFavoriteTeams } = useProfile();

  const handleSave = async (teamIds: string[]) => {
    await updateFavoriteTeams(teamIds);
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <p>Favorite teams: {profile?.favorite_teams?.length || 0}</p>
      {/* ... */}
    </div>
  );
}
```

### API Calls

```typescript
// Get profile
const response = await fetch("/api/profile");
const profile = await response.json();

// Update favorite teams
await fetch("/api/profile", {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    favorite_teams: ["team-id-1", "team-id-2"],
  }),
});

// Get all teams
const teamsResponse = await fetch("/api/teams");
const { teams } = await teamsResponse.json();

// Get teams for specific league
const nflTeams = await fetch("/api/teams?league=NFL");
```

## Setup Instructions

### 1. Run Database Migration

In your SQL editor (when a store is chosen), run:

```bash
db/migrations/002_add_profile_preferences.sql
```

Or if using the user store (vendor undecided) CLI:

```bash
# apply adapted db/migrations for your host
```

### 2. Verify Migration

Check that the profiles table has the new columns:

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'profiles';
```

Should show:

- `id` (uuid)
- `email` (text)
- `favorite_teams` (ARRAY)
- `kalshi_api_key` (text)
- `created_at` (timestamp with time zone)
- `updated_at` (timestamp with time zone)

### 3. Test the Feature

1. Navigate to `/profile`
2. Click "Favorite Teams"
3. Search and select teams
4. Click "Save"
5. Verify the count updates

## Features

### ✅ Implemented

- [x] Profile API endpoints (GET, PATCH)
- [x] Teams API endpoint
- [x] Favorite teams selection UI
- [x] Search and filter teams
- [x] Profile data hook
- [x] Database schema and RLS
- [x] Auto-create profile on signup
- [x] Display user email
- [x] Favorite teams count display

### 🚧 Coming Soon

- [ ] Notifications preferences
- [ ] Kalshi API key management
- [ ] Profile picture upload
- [ ] Display name customization
- [ ] Timezone preferences
- [ ] Email preferences

## Integration with Other Features

### Games Filtering

The favorite teams can be used to filter games:

```typescript
// In /app/api/games/route.ts
const tab = searchParams.get("tab");

if (tab === "teams" && profile?.favorite_teams?.length > 0) {
  // Filter games where home_team_id or away_team_id is in favorite_teams
  games = games.filter(
    (game) =>
      profile.favorite_teams.includes(game.home_team_id) ||
      profile.favorite_teams.includes(game.away_team_id)
  );
}
```

### Notifications

When implemented, favorite teams can be used to:

- Send notifications for game start times
- Alert when odds change for favorite team games
- Notify when favorite teams score

## Security

- All profile data is protected by Row Level Security (RLS)
- Users can only access their own profile
- API key encryption for sensitive data (Kalshi)
- Auth required for all profile operations

## Performance

- Teams data cached for 7 days (rarely changes)
- Profile data fetched once and cached in React state
- Optimistic updates for instant UI feedback
- Indexed queries for fast lookups

## Troubleshooting

### Profile not found

If you get a "profile not found" error:

1. Check that the migration ran successfully
2. Verify the trigger is created: `on_auth_user_created`
3. Sign out and sign back in to trigger profile creation

### Teams not loading

If teams don't load:

1. Check ESPN API is accessible
2. Verify Redis is configured (optional but helps)
3. Check browser console for errors

### Favorite teams not saving

If favorite teams don't save:

1. Check RLS policies are enabled
2. Verify user is authenticated
3. Check network tab for API errors
4. Verify `favorite_teams` column exists in database

## Future Enhancements

1. **Team Sync**: Automatically sync teams from database instead of ESPN
2. **Team Search**: Improve search with fuzzy matching
3. **Recent Teams**: Show recently viewed teams
4. **Popular Teams**: Show most popular teams among users
5. **Import/Export**: Allow users to export/import preferences
6. **Social Features**: See what teams friends follow

## Testing

### Manual Testing Checklist

- [ ] Can view profile page
- [ ] Email displays correctly
- [ ] Can open favorite teams modal
- [ ] Can search teams
- [ ] Can filter by league
- [ ] Can select/deselect teams
- [ ] Count updates after saving
- [ ] Changes persist after page reload
- [ ] Works on mobile devices
- [ ] Sign out works correctly

### API Testing

```bash
# Test profile GET (requires auth)
curl -H "Authorization: Bearer YOUR_JWT" \
  http://localhost:3000/api/profile

# Test profile PATCH (requires auth)
curl -X PATCH \
  -H "Authorization: Bearer YOUR_JWT" \
  -H "Content-Type: application/json" \
  -d '{"favorite_teams":["123","456"]}' \
  http://localhost:3000/api/profile

# Test teams GET (no auth required)
curl http://localhost:3000/api/teams
curl http://localhost:3000/api/teams?league=NFL
```

## Notes

- Team IDs are ESPN team IDs (e.g., "123" for a specific team)
- Teams are fetched from live ESPN data, so they're always current
- The teams API caches results to avoid excessive ESPN API calls
- Profile updates are optimistic - UI updates immediately
