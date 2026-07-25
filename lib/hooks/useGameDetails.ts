"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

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
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 30000;
      if (data.header.status === "live") return 30000;
      if (data.header.status === "scheduled") return 60000;
      return 300000;
    },
  });
}
