import { DEFAULT_LEAGUES, isLeagueId } from "./leagues";
import type { FavoriteTeam, LeagueId, Preferences, WatchedGame } from "./types";
import { pruneWatchlist } from "./watchlist";

/**
 * Preferences live in a cookie rather than only localStorage.
 *
 * That's deliberate: the "All" feed is server-rendered, and the server needs to
 * know which leagues to fetch *before* it renders. Reading prefs from a cookie
 * means we fetch exactly the user's leagues on the first pass — no flash of the
 * wrong slate, and no fetching all eleven leagues just in case.
 *
 * This module stays free of `next/headers` so client components can import the
 * cookie name and serializer. Server-side reading lives in ./prefs.server.ts.
 */

export const PREFS_COOKIE = "sports_prefs";

export const DEFAULT_PREFERENCES: Preferences = {
  leagues: DEFAULT_LEAGUES,
  teams: [],
  watching: [],
  showOdds: true,
  finalsLast: true,
};

function parseWatchedGames(raw: unknown): WatchedGame[] {
  if (!Array.isArray(raw)) return [];

  return raw.filter((entry): entry is WatchedGame => {
    if (!entry || typeof entry !== "object") return false;
    const game = entry as Partial<WatchedGame>;
    return (
      typeof game.eventId === "string" &&
      typeof game.startsAt === "string" &&
      typeof game.shortName === "string" &&
      isLeagueId(game.league as string)
    );
  });
}

export function parsePreferences(raw: string | undefined): Preferences {
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<Preferences>;

    const leagues = Array.isArray(parsed.leagues)
      ? parsed.leagues.filter((id): id is LeagueId => typeof id === "string" && isLeagueId(id))
      : DEFAULT_PREFERENCES.leagues;

    const teams = Array.isArray(parsed.teams)
      ? parsed.teams.filter(
          (team): team is FavoriteTeam =>
            !!team &&
            typeof team === "object" &&
            typeof (team as FavoriteTeam).teamId === "string" &&
            isLeagueId((team as FavoriteTeam).league),
        )
      : [];

    const watching = pruneWatchlist(parseWatchedGames(parsed.watching));

    return {
      leagues: leagues.length ? leagues : DEFAULT_PREFERENCES.leagues,
      teams,
      watching,
      showOdds: parsed.showOdds !== false,
      finalsLast: parsed.finalsLast !== false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function serializePreferences(prefs: Preferences): string {
  return encodeURIComponent(JSON.stringify(prefs));
}
