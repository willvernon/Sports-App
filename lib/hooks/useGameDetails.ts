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
    staleTime: 15_000,
    refetchInterval: (query) => {
      const status = query.state.data?.header.status;
      if (status === "live") return 30_000;
      if (status === "scheduled") return 60_000;
      // Final / closed — almost never changes in mock; long poll only as safety.
      return false;
    },
  });
}
