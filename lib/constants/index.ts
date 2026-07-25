import { League } from "../types";

export const LEAGUES: { value: League; label: string }[] = [
  { value: "NFL", label: "NFL" },
  { value: "NBA", label: "NBA" },
  { value: "CFB", label: "CFB" },
  { value: "CBB", label: "CBB" },
];

export const SPORT_FILTERS = [
  { value: "all", label: "All" },
  { value: "pro", label: "Pro" },
  { value: "college", label: "College" },
] as const;

export const FILTER_TABS = [
  { value: "all", label: "All Games" },
  { value: "teams", label: "My Teams" },
  { value: "watching", label: "Watching" },
] as const;

export const BET_TYPES = [
  { value: "moneyline", label: "Moneyline" },
  { value: "spread", label: "Spread" },
  { value: "total", label: "Total" },
  { value: "prop", label: "Prop" },
] as const;

export const ESPN_API_BASE = "https://site.api.espn.com/apis/site/v2/sports";

export const LEAGUE_ENDPOINTS: Record<League, string> = {
  NFL: `${ESPN_API_BASE}/football/nfl/scoreboard`,
  NBA: `${ESPN_API_BASE}/basketball/nba/scoreboard`,
  CFB: `${ESPN_API_BASE}/football/college-football/scoreboard`,
  CBB: `${ESPN_API_BASE}/basketball/mens-college-basketball/scoreboard`,
};

// Cache TTLs in seconds
export const CACHE_TTL = {
  LIVE_GAME: 30,
  SCHEDULED_GAME_SOON: 300, // 5 minutes
  SCHEDULED_GAME_FAR: 3600, // 1 hour
  FINAL_GAME: 86400, // 24 hours
  TEAM_DATA: 604800, // 7 days
  KALSHI_MARKETS: 300, // 5 minutes
} as const;

// Polling intervals in milliseconds
export const POLLING_INTERVALS = {
  LIVE_GAMES: 30000, // 30 seconds
  SCHEDULED_GAMES: 300000, // 5 minutes
  BETS: 30000, // 30 seconds
} as const;

// Watchlist configuration
export const WATCHLIST_CONFIG = {
  STALE_GAME_THRESHOLD_MS: 6 * 60 * 60 * 1000, // 6 hours after game ends
} as const;
