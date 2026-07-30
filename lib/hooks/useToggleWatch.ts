"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

export function useToggleWatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (gameId: string) => getProvider().toggleWatch(gameId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["games"] });
      qc.invalidateQueries({ queryKey: ["watchlist"] });
    },
  });
}
