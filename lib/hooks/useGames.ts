"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { DateScope, GamesFilter, League } from "@/lib/types";

export function useGames(
  league: League | "all",
  dateScope: DateScope,
  filter: GamesFilter = "all",
  teamId?: string | null
) {
  const resolvedTeamId = teamId || null;
  // When filtering by team, league/filter are forced to "all" by the page —
  // keep them out of the key to avoid redundant cache entries.
  const queryKey = resolvedTeamId
    ? (["games", dateScope, resolvedTeamId] as const)
    : (["games", league, dateScope, filter, null] as const);

  return useQuery({
    queryKey,
    queryFn: () =>
      getProvider().getGames({
        league: resolvedTeamId ? "all" : league,
        dateScope,
        filter: resolvedTeamId ? "all" : filter,
        teamId: resolvedTeamId || undefined,
      }),
    // Mock is stable; once real, live still overrides via refetchInterval.
    staleTime: dateScope === "yesterday" ? 5 * 60_000 : 15_000,
    placeholderData: (prev) => prev,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data?.games?.length) {
        // Empty slate — don't hammer; recheck occasionally in case of mock/live flip.
        return dateScope === "today" ? 60_000 : 5 * 60_000;
      }
      const hasLive = data.games.some((g) => g.status === "live");
      if (hasLive) return 30_000;
      if (dateScope === "today") return 60_000;
      if (dateScope === "upcoming") return 5 * 60_000;
      // Yesterday / finals — almost static.
      return 10 * 60_000;
    },
  });
}
