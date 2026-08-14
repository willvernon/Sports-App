"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import { POLLING_INTERVALS } from "@/lib/constants";

export function useGameDetails(gameId: string | null) {
  return useQuery({
    queryKey: ["gameDetails", gameId],
    enabled: Boolean(gameId),
    queryFn: async () => {
      if (!gameId) throw new Error("gameId required");
      const detail = await getProvider().getGameDetail(gameId);
      if (!detail) throw new Error("Game not found");
      return detail;
    },
    staleTime: 15_000,
    refetchInterval: (query) => {
      const status = query.state.data?.header.status;
      if (status === "live") return POLLING_INTERVALS.LIVE_GAMES;
      if (status === "scheduled") return POLLING_INTERVALS.SCHEDULED_GAMES;
      return false;
    },
  });
}
