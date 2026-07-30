"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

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
      if (status === "live") return 30_000;
      if (status === "scheduled") return 60_000;
      return false;
    },
  });
}
