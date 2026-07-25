"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { PeriodTabs } from "@/components/layout/PeriodTabs";
import { SportSelector, type SportValue } from "@/components/layout/SportSelector";
import { GamesFilterMenu } from "@/components/layout/GamesFilterMenu";
import { GameCard } from "@/components/scores/GameCard";
import { FantasyBin } from "@/components/fantasy/FantasyBin";
import { Skeleton } from "@/components/ui/skeleton";
import { useGames } from "@/lib/hooks/useGames";
import { useBets } from "@/lib/hooks/useBets";
import { useFantasyRoster } from "@/lib/hooks/useFantasyRoster";
import { useToggleWatch } from "@/lib/hooks/useToggleWatch";
import { getProvider } from "@/lib/data";
import type { DateScope, GamesFilter } from "@/lib/types";

const GameDetailSheet = dynamic(
  () =>
    import("@/components/scores/GameDetailSheet").then(
      (mod) => mod.GameDetailSheet
    ),
  { ssr: false }
);

const BetCarousel = dynamic(
  () => import("@/components/bets/BetCarousel").then((mod) => mod.BetCarousel),
  { ssr: false }
);

const SPORTS: SportValue[] = ["all", "NFL", "NBA", "CFB", "CBB"];
const SCOPES: DateScope[] = ["yesterday", "today", "upcoming"];
const FILTERS: GamesFilter[] = ["all", "teams", "watching"];

function parseSport(value: string | null): SportValue {
  if (value && (SPORTS as string[]).includes(value)) return value as SportValue;
  return "all";
}

function parseScope(value: string | null): DateScope {
  if (value && (SCOPES as string[]).includes(value)) return value as DateScope;
  return "today";
}

function parseFilter(value: string | null): GamesFilter {
  if (value && (FILTERS as string[]).includes(value)) {
    return value as GamesFilter;
  }
  return "all";
}

function ScoresContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const teamId = searchParams.get("team");

  const sport = parseSport(searchParams.get("sport"));
  const dateScope = parseScope(searchParams.get("scope"));
  const filter = parseFilter(searchParams.get("filter"));

  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

  const effectiveSport: SportValue = teamId ? "all" : sport;
  const effectiveFilter: GamesFilter = teamId ? "all" : filter;

  const { data: gamesData, isLoading: gamesLoading } = useGames(
    effectiveSport,
    dateScope,
    effectiveFilter,
    teamId
  );
  const { data: betsData } = useBets();
  const { data: fantasyPlayers, isLoading: fantasyLoading } =
    useFantasyRoster();
  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => getProvider().getTeams(),
    enabled: Boolean(teamId),
    staleTime: 60 * 60 * 1000,
  });
  const toggleWatch = useToggleWatch();

  const games = gamesData?.games || [];
  const watchlist = gamesData?.watchlist || [];
  const activeBets = (betsData?.bets || []).filter(
    (bet) => bet.status === "pending"
  );

  const selectedGame =
    selectedGameId == null
      ? null
      : (games.find((g) => g.id === selectedGameId) ?? null);

  useEffect(() => {
    if (!selectedGameId || gamesLoading) return;
    const list = gamesData?.games;
    if (!list) return;
    if (!list.some((g) => g.id === selectedGameId)) {
      setSelectedGameId(null);
    }
  }, [selectedGameId, gamesData?.games, gamesLoading]);

  const teamLabel =
    teams?.find((t) => t.id === teamId)?.abbreviation ??
    games.find((g) => g.home_team_id === teamId)?.home_team?.abbreviation ??
    games.find((g) => g.away_team_id === teamId)?.away_team?.abbreviation ??
    "Team";

  function replaceParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      const isDefault =
        (key === "sport" && value === "all") ||
        (key === "scope" && value === "today") ||
        (key === "filter" && value === "all");
      if (value == null || value === "" || isDefault) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    const qs = params.toString();
    router.replace(qs ? `/scores?${qs}` : "/scores", { scroll: false });
  }

  return (
    <>
      <main className="container max-w-2xl space-y-5 px-4 py-4 md:px-6 md:py-6">
        <FantasyBin players={fantasyPlayers || []} isLoading={fantasyLoading} />

        {teamId && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/teams/${teamId}`}
              className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/15"
            >
              Team: {teamLabel} → Dashboard
            </Link>
            <button
              type="button"
              aria-label="Clear team filter"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
              onClick={() => replaceParams({ team: null })}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="space-y-3">
          {!teamId && (
            <SportSelector
              value={sport}
              onChange={(value) => replaceParams({ sport: value })}
            />
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <PeriodTabs
                value={dateScope}
                onChange={(value) => replaceParams({ scope: value })}
              />
            </div>
            {!teamId && (
              <GamesFilterMenu
                filter={filter}
                onFilterChange={(value) => replaceParams({ filter: value })}
              />
            )}
          </div>
        </div>

        {activeBets.length > 0 && <BetCarousel bets={activeBets} />}

        <section className="space-y-2" aria-label="Games">
          {gamesLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[120px] w-full rounded-2xl" />
            ))
          ) : games.length === 0 ? (
            <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
              <p className="text-sm font-medium">No games</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try another day or filter.
              </p>
            </div>
          ) : (
            games.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                isWatching={watchlist.includes(game.id)}
                onToggleWatch={() => toggleWatch.mutate(game.id)}
                onClick={() => setSelectedGameId(game.id)}
                showLeagueBadge={
                  Boolean(teamId) || sport === "all" || filter !== "all"
                }
              />
            ))
          )}
        </section>
      </main>

      <GameDetailSheet
        game={selectedGame}
        open={Boolean(selectedGame)}
        onOpenChange={(open) => {
          if (!open) setSelectedGameId(null);
        }}
        isWatching={
          selectedGame ? watchlist.includes(selectedGame.id) : false
        }
        onToggleWatch={() => {
          if (selectedGame) toggleWatch.mutate(selectedGame.id);
        }}
      />
    </>
  );
}

export default function ScoresPage() {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      <Suspense
        fallback={
          <main className="container max-w-2xl space-y-4 px-4 py-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </main>
        }
      >
        <ScoresContent />
      </Suspense>
      <BottomNav />
    </div>
  );
}
