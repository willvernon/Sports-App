"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

export function useFantasyRoster() {
  return useQuery({
    queryKey: ["fantasyRoster"],
    queryFn: () => getProvider().getFantasyRoster(),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}
