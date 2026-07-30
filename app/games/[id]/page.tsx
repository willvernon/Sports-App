"use client";

import { useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { GameDetailView } from "@/components/scores/GameDetailView";
import { useGame } from "@/lib/hooks/useGame";
import { useToggleWatch } from "@/lib/hooks/useToggleWatch";
import { useQuery } from "@tanstack/react-query";
import { getProvider } from "@/lib/data";

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? decodeURIComponent(params.id) : null;

  const {
    data: game,
    isLoading,
    isError,
    refetch,
  } = useGame(id);

  const { data: watchlist = [] } = useQuery({
    queryKey: ["watchlist"],
    queryFn: () => getProvider().getWatchlist(),
    staleTime: 30_000,
  });
  const toggleWatch = useToggleWatch();

  const goBack = useCallback(() => {
    // Prefer history so filter/scope on /scores is preserved; fall back to slate.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/scores");
  }, [router]);

  if (isLoading) {
    return (
      <AppShell width="feed" className="space-y-4">
        <BackBar onBack={goBack} />
        <Skeleton className="h-10 w-48 rounded-lg" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-3 lg:grid-cols-3">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  if (isError || !game) {
    return (
      <AppShell width="feed" className="space-y-4">
        <BackBar onBack={goBack} />
        <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
          <p className="text-sm font-medium">Game not found</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            This matchup may have aged off the scoreboard, or the link is
            invalid.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="min-h-[44px] rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => router.push("/scores")}
              className="min-h-[44px] rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-white/10"
            >
              Back to scores
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const isWatching = watchlist.includes(game.id);

  return (
    <AppShell width="feed">
      <BackBar onBack={goBack} label="Scores" />
      <GameDetailView
        game={game}
        isWatching={isWatching}
        onToggleWatch={() => toggleWatch.mutate(game.id)}
        variant="page"
      />
    </AppShell>
  );
}

function BackBar({
  onBack,
  label = "Back",
}: {
  onBack: () => void;
  label?: string;
}) {
  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-1 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
        aria-label={`Back to ${label}`}
      >
        <ChevronLeft className="h-5 w-5" />
        {label}
      </button>
    </div>
  );
}
