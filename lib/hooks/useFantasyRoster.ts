"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

/**
 * Fantasy strip on the scores dashboard.
 * Live ESPN mode returns an empty roster; mock mode shows sample players.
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
