# Observability & Analytics Guide

> **2026-07:** Much of this guide assumed a cloud user DB (historically Supabase) for activity tables. **That path is not wired** and the vendor is **undecided**. Sentry may still apply; DB-backed analytics does not until a store is chosen. Prefer `README.md` / `AGENTS.md`.

This guide explains historical/planned observability patterns for monitoring user activity, tracking errors, and understanding app usage.

## Overview

The observability system includes:

- **User Activity Tracking**: Track user actions (bets, views, etc.)
- **Error Logging**: Automatically log errors to the database
- **Admin Stats Dashboard**: Quick health check endpoint
- **Automatic Cleanup**: Old logs are automatically deleted

## Database Tables

### `user_activity`

Tracks all user actions in the app.

**Columns:**

- `id` - Unique identifier
- `user_id` - User who performed the action
- `action` - Action type (e.g., 'bet_placed', 'game_viewed')
- `metadata` - JSON data with additional context
- `created_at` - When the action occurred

**Example queries:**

```sql
-- Most popular leagues this week
SELECT
  metadata->>'league' as league,
  COUNT(*) as views
FROM user_activity
WHERE action = 'game_viewed'
AND created_at > NOW() - INTERVAL '7 days'
GROUP BY metadata->>'league'
ORDER BY views DESC;

-- Daily active users
SELECT
  DATE(created_at) as date,
  COUNT(DISTINCT user_id) as active_users
FROM user_activity
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- User engagement by action
SELECT
  action,
  COUNT(*) as count
FROM user_activity
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY action
ORDER BY count DESC;
```

### `error_logs`

Stores application errors for debugging.

**Columns:**

- `id` - Unique identifier
- `user_id` - User who encountered the error (nullable)
- `error_type` - Type of error (e.g., 'api_error', 'client_error')
- `message` - Error message
- `stack_trace` - Stack trace for debugging
- `url` - URL where error occurred
- `severity` - 'low', 'medium', 'high', or 'critical'
- `created_at` - When the error occurred

**Example queries:**

```sql
-- Critical errors today
SELECT *
FROM error_logs
WHERE severity = 'critical'
AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Most common errors this week
SELECT
  error_type,
  message,
  COUNT(*) as occurrences
FROM error_logs
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY error_type, message
ORDER BY occurrences DESC
LIMIT 10;

-- Error rate over time
SELECT
  DATE_TRUNC('hour', created_at) as hour,
  COUNT(*) as error_count,
  COUNT(DISTINCT user_id) as affected_users
FROM error_logs
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY hour
ORDER BY hour DESC;
```

## Using the Analytics Functions

### Server-Side Tracking

In API routes or server components:

```typescript
import { trackActivity, ActivityActions } from "@/lib/utils/analytics";

// Track a bet placement
await trackActivity(userId, ActivityActions.BET_PLACED, {
  game_id: "123",
  league: "NFL",
  bet_type: "moneyline",
  amount: 100,
});

// Track a game view
await trackActivity(userId, ActivityActions.GAME_VIEWED, {
  game_id: "456",
  league: "NBA",
});

// Track custom action
await trackActivity(userId, "custom_action", {
  custom_field: "value",
});
```

### Client-Side Tracking

In React components:

```typescript
"use client";

import { trackActivityClient, ActivityActions } from "@/lib/utils/analytics";

function MyComponent() {
  const handleClick = async () => {
    // Track the action
    await trackActivityClient(ActivityActions.GAME_DETAIL_OPENED, {
      game_id: gameId,
      league: "NFL",
    });
  };

  return <button onClick={handleClick}>View Game</button>;
}
```

### Error Logging

Server-side:

```typescript
import { logError, ErrorTypes } from "@/lib/utils/analytics";

try {
  // Your code
} catch (error) {
  await logError(error, {
    userId: session?.user?.id,
    errorType: ErrorTypes.API_ERROR,
    url: "/api/bets",
    severity: "high",
  });
}
```

Client-side:

```typescript
import { logErrorClient, ErrorTypes } from "@/lib/utils/analytics";

try {
  // Your code
} catch (error) {
  await logErrorClient(error, {
    errorType: ErrorTypes.VALIDATION_ERROR,
    severity: "low",
  });
}
```

### Error Boundary

Wrap your app or components with the ErrorBoundary:

```typescript
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function Layout({ children }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
```

## Admin Stats Dashboard

### Setup

1. Generate a secure admin key:

```bash
openssl rand -base64 32
```

2. Add to your `.env.local`:

```env
ADMIN_KEY=your-generated-key-here
```

3. Deploy to production with the env var set in Vercel

### Usage

Access your stats dashboard:

```
https://yourapp.com/api/admin/stats?key=YOUR_ADMIN_KEY
```

**Response:**

```json
{
  "total_users": 150,
  "active_today": 42,
  "active_week": 98,
  "bets_today": 67,
  "bets_week": 423,
  "errors_today": 2,
  "errors_week": 8,
  "popular_leagues": [
    { "league": "NFL", "views": 1234 },
    { "league": "NBA", "views": 987 }
  ],
  "timestamp": "2026-01-02T12:34:56.789Z"
}
```

**Bookmark this URL** and check it daily to monitor app health!

### Create a Simple Dashboard (Optional)

You can create a simple HTML page to visualize the stats:

```html
<!DOCTYPE html>
<html>
  <head>
    <title>Sports App Stats</title>
    <script>
      async function loadStats() {
        const key = prompt("Enter admin key:");
        const response = await fetch(
          `https://yourapp.com/api/admin/stats?key=${key}`
        );
        const stats = await response.json();
        document.getElementById("stats").innerHTML = JSON.stringify(
          stats,
          null,
          2
        );
      }
    </script>
  </head>
  <body>
    <h1>Sports App Stats</h1>
    <button onclick="loadStats()">Load Stats</button>
    <pre id="stats"></pre>
  </body>
</html>
```

## Automatic Cleanup

Old logs are automatically deleted weekly via cron job:

- **Activity logs**: Deleted after 90 days
- **Low severity errors**: Deleted after 30 days
- **Medium severity errors**: Deleted after 90 days
- **High/critical errors**: Kept indefinitely

The cleanup runs every Sunday at 2 AM (configured in `vercel.json`).

## Activity Actions Reference

Pre-defined action types (use these for consistency):

```typescript
// Auth
ActivityActions.LOGIN;
ActivityActions.LOGOUT;
ActivityActions.SIGNUP;

// Bets
ActivityActions.BET_PLACED;
ActivityActions.BET_UPDATED;
ActivityActions.BET_DELETED;
ActivityActions.BET_VIEWED;

// Games
ActivityActions.GAME_VIEWED;
ActivityActions.GAME_DETAIL_OPENED;

// Watchlist
ActivityActions.WATCHLIST_ADDED;
ActivityActions.WATCHLIST_REMOVED;

// Profile
ActivityActions.PROFILE_UPDATED;
ActivityActions.FAVORITE_TEAMS_UPDATED;

// Navigation
ActivityActions.PAGE_VIEW;
ActivityActions.TAB_CHANGED;
ActivityActions.LEAGUE_CHANGED;
```

## Error Types Reference

Pre-defined error types:

```typescript
ErrorTypes.API_ERROR; // API endpoint errors
ErrorTypes.CLIENT_ERROR; // Client-side errors
ErrorTypes.VALIDATION_ERROR; // Form validation errors
ErrorTypes.AUTH_ERROR; // Authentication errors
ErrorTypes.NETWORK_ERROR; // Network/fetch errors
ErrorTypes.DATABASE_ERROR; // Database query errors
ErrorTypes.EXTERNAL_API_ERROR; // ESPN/Kalshi API errors
```

## Common Use Cases

### 1. Track Page Views

```typescript
// In your page component
useEffect(() => {
  trackActivityClient(ActivityActions.PAGE_VIEW, {
    page: "/scores",
    league: currentLeague,
  });
}, [currentLeague]);
```

### 2. Track Feature Usage

```typescript
// When user changes league
const handleLeagueChange = (league: string) => {
  setLeague(league);
  trackActivityClient(ActivityActions.LEAGUE_CHANGED, { league });
};
```

### 3. Monitor API Errors

```typescript
// In your API route
try {
  const data = await fetchFromESPN();
  return NextResponse.json(data);
} catch (error) {
  await logError(error, {
    errorType: ErrorTypes.EXTERNAL_API_ERROR,
    url: "/api/games",
    severity: "high",
  });
  return NextResponse.json({ error: "Failed to fetch games" }, { status: 500 });
}
```

### 4. Track User Engagement

```typescript
// Track when users interact with features
const handleAddToWatchlist = async (gameId: string) => {
  await addToWatchlist(gameId);
  // Tracking is already integrated in the API route
};
```

## Performance Considerations

- **Async operations**: All tracking is async and won't block your app
- **Silent failures**: If tracking fails, it won't crash your app
- **Minimal overhead**: Tracking adds ~10-20ms per request
- **Automatic cleanup**: Old data is deleted to keep database performant

## Privacy & Security

- **RLS enabled**: Users can only see their own activity
- **Service role**: Server-side tracking bypasses RLS securely
- **No PII**: Don't log sensitive data in metadata
- **Admin key**: Keep your ADMIN_KEY secret (never commit to git)

## Troubleshooting

### Activity not being tracked

1. Check that service credentials are set (if a user store is configured)
2. Verify the migration has been run
3. Check server logs for errors
4. Ensure RLS policies are correct

### Stats endpoint returns 401

1. Verify `ADMIN_KEY` is set in environment variables
2. Check that you're passing the correct key in the URL
3. Ensure the key matches exactly (no extra spaces)

### Cleanup cron not running

1. Verify `CRON_SECRET` is set in Vercel
2. Check Vercel cron logs in the dashboard
3. Ensure the cron schedule is correct in `vercel.json`

## Next Steps

Once you have 100+ users, consider:

- Setting up automated alerts for critical errors
- Creating a proper admin dashboard with charts
- Adding more detailed analytics (conversion funnels, retention cohorts)
- Implementing A/B testing with feature flags

For now, the simple stats endpoint is perfect for monitoring your app's health! 🚀
