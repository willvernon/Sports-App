import { League } from "../types";

export const LEAGUES: { value: League; label: string }[] = [
  { value: "NFL", label: "NFL" },
  { value: "NBA", label: "NBA" },
  { value: "CFB", label: "CFB" },
  { value: "CBB", label: "CBB" },
];

/**
 * Primary navigation, defined once.
 *
 * Previously this array lived in both BottomNav and Header with different
 * contents and two different `isActive` predicates. Every nav surface —
 * bottom bar, header, desktop sidebar — now reads from here.
 *
 * `icon` is intentionally a string key rather than a component so this module
 * stays free of React imports and can be used server-side.
 */
export type NavIconKey = "scores" | "search" | "profile";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconKey;
  /** Detail routes that should keep this item highlighted. */
  ownedPrefixes?: string[];
  /** Bottom bar is thumb-limited; the sidebar has room for everything. */
  showInBottomNav: boolean;
}

/**
 * Personal bet tracking (/bets) is parked for now so nav stays focused on
 * scores + stats. Lib + routes remain for a later restore.
 */
export const NAV_ITEMS: NavItem[] = [
  {
    href: "/scores",
    label: "Scores",
    icon: "scores",
    // Team and player pages are reached from the scores feed, so the Scores
    // item stays lit rather than leaving the user with no active nav item.
    ownedPrefixes: ["/teams", "/players", "/games"],
    showInBottomNav: true,
  },
  { href: "/search", label: "Search", icon: "search", showInBottomNav: true },
  { href: "/profile", label: "Profile", icon: "profile", showInBottomNav: true },
];

/** Single active-route predicate, shared by every nav surface. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  // Match on a path segment boundary so "/searchfoo" never matches "/search".
  if (pathname.startsWith(`${item.href}/`)) return true;
  return (item.ownedPrefixes ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export const SPORT_FILTERS = [
  { value: "all", label: "All" },
  { value: "pro", label: "Pro" },
  { value: "college", label: "College" },
] as const;

export const FILTER_TABS = [
  { value: "all", label: "All Games" },
  { value: "teams", label: "My Teams" },
  { value: "leagues", label: "My Leagues" },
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
