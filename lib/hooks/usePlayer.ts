"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { SearchType } from "@/lib/types";

const PLAYER_STALE = 2 * 60_000;

export function usePlayerSearch(q: string, type: SearchType = "all") {
  const trimmed = q.trim();
  return useQuery({
    queryKey: ["search", trimmed, type],
    queryFn: () => getProvider().search({ q: trimmed, type }),
    enabled: trimmed.length >= 2,
    placeholderData: (prev) => prev,
    staleTime: 30_000,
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
    staleTime: PLAYER_STALE,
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
    staleTime: PLAYER_STALE,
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
    staleTime: PLAYER_STALE,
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
    staleTime: PLAYER_STALE,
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
    staleTime: 5 * 60_000,
  });
}
