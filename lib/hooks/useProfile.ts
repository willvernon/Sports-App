"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { Profile } from "@/lib/types";

export function useProfile() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["profile"],
    queryFn: () => getProvider().getProfile(),
    staleTime: 60_000,
  });

  const updateMutation = useMutation({
    mutationFn: (updates: Partial<Profile>) =>
      getProvider().updateProfile(updates),
    onSuccess: (data) => {
      qc.setQueryData(["profile"], data);
      qc.invalidateQueries({ queryKey: ["games"] });
    },
  });

  const updateFavoriteTeams = async (teamIds: string[]) => {
    const result = await getProvider().setFavoriteTeams(teamIds);
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["games"] });
    return { ...query.data!, favorite_teams: result };
  };

  return {
    profile: query.data ?? null,
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    updateProfile: (updates: Partial<Profile>) =>
      updateMutation.mutateAsync(updates),
    updateFavoriteTeams,
    refetch: query.refetch,
  };
}
