"use client";

import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { UserBet } from "@/lib/types";
import {
  getBetJournalStats,
  getLiveTicketState,
} from "@/lib/data/mock/pro";

export function usePlayerPro(id: string | null) {
  return useQuery({
    queryKey: ["playerPro", id],
    enabled: Boolean(id),
    queryFn: () => getProvider().getPlayerPro(id as string),
    staleTime: 60_000,
  });
}

export function useTeamPro(id: string | null) {
  return useQuery({
    queryKey: ["teamPro", id],
    enabled: Boolean(id),
    queryFn: () => getProvider().getTeamPro(id as string),
    staleTime: 60_000,
  });
}

export function useGamePro(id: string | null) {
  return useQuery({
    queryKey: ["gamePro", id],
    enabled: Boolean(id),
    queryFn: () => getProvider().getGamePro(id as string),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

/**
 * Pure client journal from already-fetched bets — not a React hook despite
 * the name (kept for call-site stability). Prefer useMemo at the call site.
 */
export function useBetJournal(bets: UserBet[] | undefined) {
  return bets ? getBetJournalStats(bets) : null;
}

export { getBetJournalStats };

export function liveTicketFor(bet: UserBet) {
  return getLiveTicketState(bet);
}
