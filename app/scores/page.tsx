"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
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
import { useProfile } from "@/lib/hooks/useProfile";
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
const FILTERS: GamesFilter[] = ["all", "teams", "leagues", "watching"];

/**
 * These return `null` when the param is absent so the caller can distinguish
 * "the user chose All" from "the user hasn't chosen" — the latter is what the
 * saved landing preference is allowed to fill in.
 */
function parseSport(value: string | null): SportValue | null {
  return value && (SPORTS as string[]).includes(value)
    ? (value as SportValue)
    : null;
}

function parseScope(value: string | null): DateScope | null {
  return value && (SCOPES as string[]).includes(value)
    ? (value as DateScope)
    : null;
}

function parseFilter(value: string | null): GamesFilter | null {
  return value && (FILTERS as string[]).includes(value)
    ? (value as GamesFilter)
    : null;
}

function ScoresContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const teamId = searchParams.get("team");

  const { profile } = useProfile();

  const sportParam = parseSport(searchParams.get("sport"));
  const filterParam = parseFilter(searchParams.get("filter"));
  const dateScope = parseScope(searchParams.get("scope")) ?? "today";

  /*
   * "Open the app and land where I set it."
   *
   * The URL always wins so a shared or bookmarked link is exact; the saved
   * preference only fills the gap when the user arrived with a bare /scores.
   * That is what makes the app open on your league, your teams or your leagues
   * without a single tap.
   */
  const sport: SportValue = sportParam ?? profile?.default_league ?? "all";
  const filter: GamesFilter = filterParam ?? profile?.default_filter ?? "all";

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
  const { data: fantasyPlayers, isLoading: fantasyLoading } = useFantasyRoster();
  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => getProvider().getTeams(),
    enabled: Boolean(teamId),
    staleTime: 60 * 60 * 1000,
  });
  const toggleWatch = useToggleWatch();

  const games = useMemo(() => gamesData?.games ?? [], [gamesData?.games]);
  const watchlist = gamesData?.watchlist ?? [];
  const activeBets = (betsData?.bets ?? []).filter(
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
      if (value == null || value === "") {
        params.delete(key);
      } else {
        /*
         * Write the value even when it equals the global default. Stripping
         * "all" used to keep the URL tidy, but now that a saved preference can
         * also supply the value, an absent param would silently snap back to
         * the preference — so choosing "All" would not stick.
         */
        params.set(key, value);
      }
    }
    const qs = params.toString();
    router.replace(qs ? `/scores?${qs}` : "/scores", { scroll: false });
  }

  const showLeagueBadge = Boolean(teamId) || sport === "all" || filter !== "all";

  return (
    <>
      <AppShell width="feed">
        {/*
          Fantasy sits directly under the nav, above the league chips — it's a
          glanceable strip rather than a section, so it reads as part of the
          header furniture instead of competing with the slate for the first
          screen.
        */}
        <div className="mb-4">
          <FantasyBin players={fantasyPlayers ?? []} isLoading={fantasyLoading} />
        </div>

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

        {/*
          Games first, always.
          The whole point of the app is to open it and see the slate, so
          nothing outranks the grid. Fantasy and active bets are useful but
          secondary: on a wide screen they sit in a side rail where they cost no
          vertical space at all, and below `xl` they drop underneath the games
          rather than pushing them off the first screen.
        */}
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_356px] xl:items-start xl:gap-6">
          <div className="space-y-4">
            {/*
              Controls stack on mobile and share a line from lg when they fit.
              They *wrap* rather than compress: a chip row squeezed into a
              scroll container hides options behind a gesture, which is the
              opposite of one-tap. Wrapping to a second line costs ~44px and
              keeps every option visible.
            */}
            <div className="space-y-3 lg:flex lg:flex-wrap lg:items-center lg:gap-x-4 lg:gap-y-3 lg:space-y-0">
              {!teamId && (
                <>
                  <SportSelector
                    value={sport}
                    onChange={(value) => replaceParams({ sport: value })}
                  />
                  <GamesFilterMenu
                    filter={filter}
                    onFilterChange={(value) => replaceParams({ filter: value })}
                  />
                </>
              )}

              <div className="lg:ml-auto lg:w-[320px]">
                <PeriodTabs
                  value={dateScope}
                  onChange={(value) => replaceParams({ scope: value })}
                />
              </div>
            </div>

            <section aria-label="Games">
              {gamesLoading ? (
                <GameGrid>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-[188px] w-full rounded-2xl" />
                  ))}
                </GameGrid>
              ) : games.length === 0 ? (
                <EmptyState filter={filter} />
              ) : (
                <GameGrid>
                  {games.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      isWatching={watchlist.includes(game.id)}
                      onToggleWatch={() => toggleWatch.mutate(game.id)}
                      onClick={() => setSelectedGameId(game.id)}
                      showLeagueBadge={showLeagueBadge}
                    />
                  ))}
                </GameGrid>
              )}
            </section>
          </div>

          {/*
            Side rail on xl, stacked below the games everywhere narrower.
            `min-w-0` + `overflow-hidden` contain the carousels inside: both use
            a `-mx-4` bleed sized for the page gutter, which doesn't exist in a
            grid column. They still scroll internally, they just stop painting
            outside the rail.
          */}
          <aside className="mt-6 min-w-0 space-y-4 xl:sticky xl:top-24 xl:mt-0 xl:overflow-hidden">
            {activeBets.length > 0 && <BetCarousel bets={activeBets} />}
          </aside>
        </div>
      </AppShell>

      <GameDetailSheet
        game={selectedGame}
        open={Boolean(selectedGame)}
        onOpenChange={(open) => {
          if (!open) setSelectedGameId(null);
        }}
        isWatching={selectedGame ? watchlist.includes(selectedGame.id) : false}
        onToggleWatch={() => {
          if (selectedGame) toggleWatch.mutate(selectedGame.id);
        }}
      />
    </>
  );
}

/**
 * One column on a phone, up to four on a large monitor.
 *
 * `items-stretch` plus the card's own `flex-col` keeps every card in a row the
 * same height with its metadata row bottom-aligned, so the grid reads as rows
 * rather than a ragged collage.
 */
function GameGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-stretch gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
      {children}
    </div>
  );
}

function EmptyState({ filter }: { filter: GamesFilter }) {
  const hint =
    filter === "teams"
      ? "No games for your teams on this day. Add more in Profile, or switch to All Games."
      : filter === "leagues"
        ? "No games in your leagues on this day. Try All Games or another date."
        : filter === "watching"
          ? "Nothing on your watchlist for this day. Star a game to follow it."
          : "Try another day or filter.";

  return (
    <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
      <p className="text-sm font-medium">No games</p>
      <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export default function ScoresPage() {
  return (
    <Suspense
      fallback={
        <AppShell width="feed" className="space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </AppShell>
      }
    >
      <ScoresContent />
    </Suspense>
  );
}
