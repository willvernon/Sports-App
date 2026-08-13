"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import { POLLING_INTERVALS } from "@/lib/constants";
import type { CreateBetInput, UpdateBetInput } from "@/lib/data";
import type { BetsResponse } from "@/lib/types";

export function useBets() {
  return useQuery({
    queryKey: ["bets"],
    queryFn: async (): Promise<BetsResponse> => {
      const bets = await getProvider().getBets();
      return { bets };
    },
    staleTime: 15000,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data?.bets) return 60000;
      const hasLivePending = data.bets.some(
        (bet) => bet.status === "pending" && bet.game?.status === "live"
      );
      return hasLivePending
        ? POLLING_INTERVALS.LIVE_GAMES
        : POLLING_INTERVALS.SCHEDULED_GAMES;
    },
  });
}

export function useCreateBet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBetInput) => getProvider().createBet(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bets"] });
    },
  });
}

export function useUpdateBet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBetInput }) =>
      getProvider().updateBet(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bets"] });
    },
  });
}

export function useDeleteBet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getProvider().deleteBet(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bets"] });
    },
  });
}
