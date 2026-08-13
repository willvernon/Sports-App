import type { EventState, SportEvent, WatchedGame } from "./types";

/**
 * One-time Watching drops finished games after a grace period past tipoff.
 * We have no reliable end timestamp from the scoreboard, so prune is based on
 * scheduled start + a typical game length + the stale threshold.
 */
export const WATCHLIST_CONFIG = {
  /** Grace after a typical game length before a final drops off Watching. */
  STALE_GAME_THRESHOLD_MS: 6 * 60 * 60 * 1000,
  /** Assumed max duration from tipoff to final (covers OT / weather delays). */
  TYPICAL_GAME_LENGTH_MS: 4 * 60 * 60 * 1000,
} as const;

export function watchKey(league: string, eventId: string): string {
  return `${league}:${eventId}`;
}

function isStaleFinal(startsAt: string, now: number): boolean {
  const start = new Date(startsAt).getTime();
  if (Number.isNaN(start)) return false;
  const dropAt =
    start + WATCHLIST_CONFIG.TYPICAL_GAME_LENGTH_MS + WATCHLIST_CONFIG.STALE_GAME_THRESHOLD_MS;
  return now > dropAt;
}

/**
 * Drop watched IDs that have finished (or been cancelled/postponed long enough)
 * and are past the stale window. Unknown IDs with only a stored `startsAt` can
 * still prune once that tipoff + grace has passed and state was last seen as
 * final/postponed. Leave pure unknowns alone when we have no state signal.
 */
export function pruneWatchlist(
  watching: WatchedGame[],
  knownGames: SportEvent[] = [],
  now = Date.now(),
): WatchedGame[] {
  if (!watching.length) return watching;

  const byKey = new Map(
    knownGames.map((game) => [watchKey(game.league, game.id), game] as const),
  );

  const next = watching.filter((entry) => {
    const live = byKey.get(watchKey(entry.league, entry.eventId));
    const state: EventState | undefined = live?.status.state ?? entry.state;
    const startsAt = live?.status.startsAt ?? entry.startsAt;

    if (state === "pre" || state === "live") return true;
    if (state === "final" || state === "postponed") {
      return !isStaleFinal(startsAt, now);
    }

    // No status known — only drop if tipoff + full grace has clearly passed
    // (stale leftovers from old days that never reappeared on a slate).
    if (!state && isStaleFinal(startsAt, now)) {
      // Without a final confirmation, keep for one extra day of grace.
      const start = new Date(startsAt).getTime();
      return now < start + WATCHLIST_CONFIG.TYPICAL_GAME_LENGTH_MS + 2 * WATCHLIST_CONFIG.STALE_GAME_THRESHOLD_MS;
    }

    return true;
  });

  if (next.length === watching.length) return watching;
  return next;
}

/** Refresh stored snapshots from the live slate so prune stays accurate offline. */
export function syncWatchlistSnapshots(
  watching: WatchedGame[],
  knownGames: SportEvent[],
): WatchedGame[] {
  if (!watching.length || !knownGames.length) return watching;

  const byKey = new Map(
    knownGames.map((game) => [watchKey(game.league, game.id), game] as const),
  );

  let changed = false;
  const next = watching.map((entry) => {
    const live = byKey.get(watchKey(entry.league, entry.eventId));
    if (!live) return entry;
    const shortName = live.shortName || entry.shortName;
    const startsAt = live.status.startsAt || entry.startsAt;
    const state = live.status.state;
    if (
      shortName === entry.shortName &&
      startsAt === entry.startsAt &&
      state === entry.state
    ) {
      return entry;
    }
    changed = true;
    return { ...entry, shortName, startsAt, state };
  });

  return changed ? next : watching;
}
