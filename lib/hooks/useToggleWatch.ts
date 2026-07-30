"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";
import type { Game } from "@/lib/types";

type GamesQueryData = {
  games: Game[];
  watchlist: string[];
};

function toggleId(list: string[], gameId: string): string[] {
  return list.includes(gameId)
    ? list.filter((id) => id !== gameId)
    : [...list, gameId];
}

/**
 * Star/unstar a game. Watchlist is local — never invalidate the ESPN slate
 * for a toggle; patch cached game queries optimistically instead.
 */
export function useToggleWatch() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (gameId: string) => getProvider().toggleWatch(gameId),

    onMutate: async (gameId) => {
      await qc.cancelQueries({ queryKey: ["games"] });
      await qc.cancelQueries({ queryKey: ["watchlist"] });

      const previousGames = qc.getQueriesData<GamesQueryData>({
        queryKey: ["games"],
      });
      const previousWatchlist = qc.getQueryData<string[]>(["watchlist"]);

      for (const [key, data] of previousGames) {
        if (!data) continue;
        const wasWatching = data.watchlist.includes(gameId);
        const nextWatchlist = toggleId(data.watchlist, gameId);

        // key shapes:
        //   ["games", league, dateScope, filter, null, timezone]
        //   ["games", dateScope, teamId, timezone]
        const isWatchingFilter =
          key[0] === "games" && key[3] === "watching" && key[4] === null;

        let nextGames = data.games;
        if (isWatchingFilter && wasWatching) {
          nextGames = data.games.filter((g) => g.id !== gameId);
        }

        qc.setQueryData<GamesQueryData>(key, {
          games: nextGames,
          watchlist: nextWatchlist,
        });
      }

      if (previousWatchlist) {
        qc.setQueryData<string[]>(
          ["watchlist"],
          toggleId(previousWatchlist, gameId)
        );
      } else {
        const anyGames = previousGames.find(([, d]) => d)?.[1];
        const base = anyGames?.watchlist ?? [];
        qc.setQueryData<string[]>(["watchlist"], toggleId(base, gameId));
      }

      return { previousGames, previousWatchlist };
    },

    onError: (_err, _gameId, context) => {
      if (!context) return;
      for (const [key, data] of context.previousGames) {
        qc.setQueryData(key, data);
      }
      if (context.previousWatchlist !== undefined) {
        qc.setQueryData(["watchlist"], context.previousWatchlist);
      }
    },

    onSuccess: (result) => {
      qc.setQueriesData<GamesQueryData>({ queryKey: ["games"] }, (old) => {
        if (!old) return old;
        return { ...old, watchlist: result.watchlist };
      });
      qc.setQueryData(["watchlist"], result.watchlist);
    },
  });
}
