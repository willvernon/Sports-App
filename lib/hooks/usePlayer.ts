"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { SearchType } from "@/lib/types";

export function usePlayerSearch(q: string, type: SearchType = "all") {
  return useQuery({
    queryKey: ["search", q, type],
    queryFn: () => getProvider().search({ q, type }),
    placeholderData: (prev) => prev,
  });
}

export function usePlayer(id: string | null) {
  return useQuery({
    queryKey: ["player", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("player id required");
      const player = await getProvider().getPlayer(id);
      if (!player) throw new Error("Player not found");
      return player;
    },
  });
}

export function usePlayerPerformances(id: string | null) {
  return useQuery({
    queryKey: ["playerPerformances", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("player id required");
      return getProvider().getPlayerPerformances(id);
    },
  });
}

export function usePlayerSplits(id: string | null) {
  return useQuery({
    queryKey: ["playerSplits", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("player id required");
      return getProvider().getPlayerSplits(id);
    },
  });
}

export function usePlayerFantasy(id: string | null) {
  return useQuery({
    queryKey: ["playerFantasy", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("player id required");
      return getProvider().getPlayerFantasy(id);
    },
  });
}

export function usePlayerCareer(id: string | null) {
  return useQuery({
    queryKey: ["playerCareer", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("player id required");
      return getProvider().getPlayerCareer(id);
    },
  });
}
