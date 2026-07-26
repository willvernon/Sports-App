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
    staleTime: 2 * 60_000,
  });
}

export function useTeamPro(id: string | null) {
  return useQuery({
    queryKey: ["teamPro", id],
    enabled: Boolean(id),
    queryFn: () => getProvider().getTeamPro(id as string),
    staleTime: 2 * 60_000,
  });
}

export function useGamePro(id: string | null) {
  return useQuery({
    queryKey: ["gamePro", id],
    enabled: Boolean(id),
    queryFn: () => getProvider().getGamePro(id as string),
    staleTime: 30_000,
    // Markets / PBP only need frequent refresh while a game is live.
    // Mock context has no status field on the bundle — peek play-by-play:
    // empty PBP + no live signal → don't poll.
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      // Live games produce play-by-play; scheduled finals don't need 60s churn.
      if (data.playByPlay.length > 0) return 45_000;
      return false;
    },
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
