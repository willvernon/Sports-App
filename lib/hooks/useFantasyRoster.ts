"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

/**
 * Fantasy strip on the scores dashboard.
 * Still mock-backed — poll gently so we don't pretend this is a live box score.
 */
export function useFantasyRoster() {
  return useQuery({
    queryKey: ["fantasyRoster"],
    queryFn: () => getProvider().getFantasyRoster(),
    staleTime: 15 * 60 * 1000,
    // Mock data doesn't need aggressive refresh; keep the strip cheap.
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });
}
