"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import { POLLING_INTERVALS } from "@/lib/constants";

/**
 * Single game card payload — polls while live so the detail page scoreboard
 * stays in sync without relying only on the list cache.
 */
export function useGame(gameId: string | null) {
  return useQuery({
    queryKey: ["game", gameId],
    enabled: Boolean(gameId),
    queryFn: async () => {
      if (!gameId) throw new Error("gameId required");
      const game = await getProvider().getGame(gameId);
      if (!game) throw new Error("Game not found");
      return game;
    },
    staleTime: 15_000,
    placeholderData: (prev) => prev,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "live") return POLLING_INTERVALS.LIVE_GAMES;
      if (status === "scheduled") return POLLING_INTERVALS.SCHEDULED_GAMES;
      return false;
    },
  });
}
