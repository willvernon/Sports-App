"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import { POLLING_INTERVALS } from "@/lib/constants";
import type { DateScope, GamesFilter, League } from "@/lib/types";

export function useGames(
  league: League | "all",
  dateScope: DateScope,
  filter: GamesFilter = "all",
  teamId?: string | null,
  options?: {
    timezone?: string;
    /** Gate until profile defaults are known so we don't fetch the wrong slate. */
    enabled?: boolean;
  }
) {
  const resolvedTeamId = teamId || null;
  const timezone = options?.timezone;
  const enabled = options?.enabled ?? true;

  // When filtering by team, league/filter are forced to "all" by the page —
  // keep them out of the key to avoid redundant cache entries.
  const queryKey = resolvedTeamId
    ? (["games", dateScope, resolvedTeamId, timezone ?? ""] as const)
    : (["games", league, dateScope, filter, null, timezone ?? ""] as const);

  return useQuery({
    queryKey,
    enabled,
    queryFn: () =>
      getProvider().getGames({
        league: resolvedTeamId ? "all" : league,
        dateScope,
        filter: resolvedTeamId ? "all" : filter,
        teamId: resolvedTeamId || undefined,
        timezone,
      }),
    staleTime:
      dateScope === "yesterday" || dateScope === "previous"
        ? 5 * 60_000
        : 15_000,
    // No placeholderData across key changes — switching Today→Yesterday must
    // not flash the previous slate. Same-key polls keep `data` automatically.
    refetchInterval: (query) => {
      const data = query.state.data;
      const hasLive = data?.games?.some((g) => g.status === "live");
      if (hasLive) return POLLING_INTERVALS.LIVE_GAMES;
      if (dateScope === "today" || dateScope === "upcoming") {
        return POLLING_INTERVALS.SCHEDULED_GAMES;
      }
      return false;
    },
  });
}
