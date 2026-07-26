"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

const TEAM_STALE = 2 * 60_000;

export function useTeam(id: string | null) {
  return useQuery({
    queryKey: ["team", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("team id required");
      const team = await getProvider().getTeam(id);
      if (!team) throw new Error("Team not found");
      return team;
    },
    staleTime: TEAM_STALE,
  });
}

export function useTeamRoster(id: string | null) {
  return useQuery({
    queryKey: ["teamRoster", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("team id required");
      return getProvider().getTeamRoster(id);
    },
    staleTime: 5 * 60_000,
  });
}

export function useTeamPerformances(id: string | null) {
  return useQuery({
    queryKey: ["teamPerformances", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("team id required");
      return getProvider().getTeamPerformances(id);
    },
    staleTime: TEAM_STALE,
  });
}

export function useTeamSplits(id: string | null) {
  return useQuery({
    queryKey: ["teamSplits", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("team id required");
      return getProvider().getTeamSplits(id);
    },
    staleTime: TEAM_STALE,
  });
}

export function useCompareMetrics(
  kind: "player" | "team" | null,
  id: string | null
) {
  return useQuery({
    queryKey: ["compareMetrics", kind, id],
    enabled: Boolean(kind && id),
    queryFn: async () => {
      if (!kind || !id) throw new Error("compare args required");
      return getProvider().getCompareMetrics(kind, id);
    },
    staleTime: TEAM_STALE,
  });
}

export function useTeamBenchmarks(id: string | null) {
  return useQuery({
    queryKey: ["team-benchmarks", id],
    queryFn: () => getProvider().getTeamBenchmarks(id as string),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useTeamPlayerAverages(id: string | null) {
  return useQuery({
    queryKey: ["team-player-averages", id],
    queryFn: () => getProvider().getTeamPlayerAverages(id as string),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}
