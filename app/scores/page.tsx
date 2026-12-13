"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PeriodTabs } from "@/components/layout/PeriodTabs";
import {
  SportSelector,
  type SportValue,
} from "@/components/layout/SportSelector";
import { GamesFilterMenu } from "@/components/layout/GamesFilterMenu";
import { GameCard } from "@/components/scores/GameCard";
import { DateSeparator } from "@/components/scores/DateSeparator";
import { FantasyBin } from "@/components/fantasy/FantasyBin";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useGames } from "@/lib/hooks/useGames";
import { useFantasyRoster } from "@/lib/hooks/useFantasyRoster";
import { useToggleWatch } from "@/lib/hooks/useToggleWatch";
import { useProfile } from "@/lib/hooks/useProfile";
import { getProvider } from "@/lib/data";
import { groupGamesByLocalDay } from "@/lib/utils/date";
import type { DateScope, Game, GamesFilter } from "@/lib/types";

const SPORTS: SportValue[] = ["all", "NFL", "NBA", "CFB", "CBB"];
const SCOPES: DateScope[] = ["previous", "yesterday", "today", "upcoming"];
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

function gameHref(gameId: string): string {
  return `/games/${encodeURIComponent(gameId)}`;
}

/** Instant detail paint from the slate without waiting on /api/games/[id]. */
function seedGameCache(
  queryClient: ReturnType<typeof useQueryClient>,
  game: Game
) {
  queryClient.setQueryData(["game", game.id], game);
}

function deviceTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

function ScoresContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const teamId = searchParams.get("team");

  const { profile, loading: profileLoading } = useProfile();

  const sportParam = parseSport(searchParams.get("sport"));
  const filterParam = parseFilter(searchParams.get("filter"));
  const scopeParam = parseScope(searchParams.get("scope"));

  /*
   * Default window is always **today**.
   *
   * If the user didn't pick a scope (bare /scores) and today's *unfiltered*
   * slate is empty, fall back to upcoming so the app never opens on a dead
   * board during offseason. Explicit `?scope=today` always stays on today.
   * Filtered empties (My Teams / Watching) stay on today with an empty state.
   */
  const [emptyTodayFallback, setEmptyTodayFallback] = useState(false);
  const dateScope: DateScope =
    scopeParam ?? (emptyTodayFallback ? "upcoming" : "today");

  /*
   * "Open the app and land where I set it."
   *
   * The URL always wins so a shared or bookmarked link is exact; the saved
   * preference only fills the gap when the user arrived with a bare /scores.
   */
  const sport: SportValue = sportParam ?? profile?.default_league ?? "all";
  const filter: GamesFilter = filterParam ?? profile?.default_filter ?? "all";

  const effectiveSport: SportValue = teamId ? "all" : sport;
  const effectiveFilter: GamesFilter = teamId ? "all" : filter;

  const userTimezone = profile?.timezone || deviceTimezone() || undefined;

  /*
   * Profile is localStorage-backed and resolves in one tick, but until then
   * default_league / default_filter / timezone are unknown. Gate the first
   * games fetch so we never burn an all/all ESPN call only to replace it.
   */
  const prefsReady = !profileLoading;

  const {
    data: gamesData,
    isLoading: gamesLoading,
    isError: gamesError,
    isFetching: gamesFetching,
    refetch: refetchGames,
  } = useGames(effectiveSport, dateScope, effectiveFilter, teamId, {
    timezone: userTimezone,
    enabled: prefsReady,
  });

  useEffect(() => {
    // User (or a link) chose a scope — never auto-override it.
    if (scopeParam != null) {
      setEmptyTodayFallback(false);
      return;
    }
    // Already fell back; wait for a new landing (scope still absent).
    if (emptyTodayFallback) return;
    if (!prefsReady || gamesLoading || gamesError || !gamesData) return;

    // Only treat a truly empty *unfiltered* today board as offseason.
    // My Teams / Watching empties are intentional filter results, not a dead slate.
    const unfilteredEmpty =
      effectiveFilter === "all" && !teamId && gamesData.games.length === 0;

    if (unfilteredEmpty && dateScope === "today") {
      setEmptyTodayFallback(true);
    }
  }, [
    scopeParam,
    emptyTodayFallback,
    prefsReady,
    gamesLoading,
    gamesError,
    gamesData,
    effectiveFilter,
    teamId,
    dateScope,
  ]);

  const { data: fantasyPlayers, isLoading: fantasyLoading } =
    useFantasyRoster();
  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => getProvider().getTeams(),
    enabled: Boolean(teamId),
    staleTime: 60 * 60 * 1000,
  });
  const { mutate: toggleWatchMutate } = useToggleWatch();

  const games = useMemo(() => gamesData?.games ?? [], [gamesData?.games]);
  const watchlist = gamesData?.watchlist ?? [];

  /** Multi-day scopes get day headers; single-day tabs stay a clean grid. */
  const gamesByDay = useMemo(() => {
    if (
      dateScope === "today" ||
      dateScope === "yesterday" ||
      games.length === 0
    ) {
      return null;
    }
    return groupGamesByLocalDay(games, userTimezone);
  }, [games, dateScope, userTimezone]);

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

  const showLeagueBadge =
    Boolean(teamId) || sport === "all" || filter !== "all";

  // Stable handlers so GameCard memo survives live polls.
  const handleToggleWatch = useCallback(
    (gameId: string) => {
      toggleWatchMutate(gameId);
    },
    [toggleWatchMutate]
  );

  const handleNavigate = useCallback(
    (game: Game) => {
      seedGameCache(queryClient, game);
    },
    [queryClient]
  );

  const showGamesSkeleton =
    !prefsReady ||
    gamesLoading ||
    (emptyTodayFallback && gamesFetching && games.length === 0);

  return (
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
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium
              hover:bg-white/15"
          >
            Team: {teamLabel} → Dashboard
          </Link>
          <button
            type="button"
            aria-label="Clear team filter"
            className="flex h-11 w-11 items-center justify-center rounded-full
              hover:bg-white/10"
            onClick={() => replaceParams({ team: null })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/*
        Games first, always. Personal bet tracking is parked — the slate and
        fantasy glance are the whole job of this page for now.
      */}
      <div className="space-y-4">
        {/*
          One wrapping row: sports + quiet filters, period tabs on the
          right from md. They wrap rather than hide behind a scroll.
        */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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

          <div
            className="min-w-[min(100%,220px)] flex-1 md:ml-auto
              md:max-w-[420px] md:flex-none"
          >
            <PeriodTabs
              value={dateScope}
              onChange={(value) => replaceParams({ scope: value })}
            />
          </div>
        </div>

        <ErrorBoundary
          fallback={
            <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
              <p className="text-sm font-medium">Something went wrong</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                The scoreboard hit an unexpected error. Reload to try again.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 min-h-[44px] rounded-full bg-white/10 px-4
                  text-sm font-medium hover:bg-white/15"
              >
                Reload
              </button>
            </div>
          }
        >
          <section aria-label="Games">
            {showGamesSkeleton ? (
              <GameGrid>
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-[200px] w-full rounded-2xl" />
                ))}
              </GameGrid>
            ) : gamesError ? (
              <div
                className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center"
              >
                <p className="text-sm font-medium">Couldn’t load live scores</p>
                <p
                  className="mx-auto mt-1 max-w-sm text-xs
                    text-muted-foreground"
                >
                  The scoreboard feed is unavailable right now. Check your
                  connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => refetchGames()}
                  className="mt-4 min-h-[44px] rounded-full bg-white/10 px-4
                    text-sm font-medium hover:bg-white/15"
                >
                  Retry
                </button>
              </div>
            ) : games.length === 0 ? (
              <EmptyState
                filter={filter}
                dateScope={dateScope}
                autoFellBack={emptyTodayFallback && scopeParam == null}
              />
            ) : gamesByDay ? (
              <div className="space-y-1">
                {gamesByDay.map((group) => (
                  <div key={group.date}>
                    <DateSeparator date={group.date} timezone={userTimezone} />
                    <GameGrid>
                      {group.games.map((game) => (
                        <GameCard
                          key={game.id}
                          game={game}
                          isWatching={watchlist.includes(game.id)}
                          onToggleWatch={handleToggleWatch}
                          href={gameHref(game.id)}
                          onNavigate={handleNavigate}
                          showLeagueBadge={showLeagueBadge}
                          timezone={userTimezone}
                        />
                      ))}
                    </GameGrid>
                  </div>
                ))}
              </div>
            ) : (
              <GameGrid>
                {games.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    isWatching={watchlist.includes(game.id)}
                    onToggleWatch={handleToggleWatch}
                    href={gameHref(game.id)}
                    onNavigate={handleNavigate}
                    showLeagueBadge={showLeagueBadge}
                    timezone={userTimezone}
                  />
                ))}
              </GameGrid>
            )}
          </section>
        </ErrorBoundary>
      </div>
    </AppShell>
  );
}

/**
 * Card grid — roomy enough for logos + names without feeling cramped.
 *
 * `auto-fill` + minmax packs as many columns as fit (≈2 on tablet,
 * 3 on laptop, 4 on the 1680 cap) without stretching into singles.
 * `items-stretch` keeps row heights even.
 */
function GameGrid({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="grid grid-cols-1 items-stretch gap-2.5
        sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-3"
    >
      {children}
    </div>
  );
}

function EmptyState({
  filter,
  dateScope,
  autoFellBack,
}: {
  filter: GamesFilter;
  dateScope: DateScope;
  autoFellBack?: boolean;
}) {
  const hint =
    filter === "teams"
      ? "No games for your teams in this window. Add more in Profile, or switch to All Games."
      : filter === "leagues"
        ? "No games in your leagues in this window. Try All Games or another date."
        : filter === "watching"
          ? "Nothing on your watchlist here. Star a game to follow it."
          : autoFellBack
            ? "No games on today’s calendar, and nothing upcoming in this window yet. Try another sport or check back later."
            : dateScope === "today"
              ? "No NFL / NBA / CFB / CBB games on the calendar today (offseason days are often empty). Check Upcoming for the next slate."
              : dateScope === "yesterday"
                ? "No finals from yesterday in these leagues. Try Last week, or Upcoming for the next slate."
                : dateScope === "previous"
                  ? "No games in the last week for these leagues. Switch to Upcoming when the season slate is loaded."
                  : "No upcoming games in this window. Try All sports or another filter.";

  return (
    <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
      <p className="text-sm font-medium">No games</p>
      <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
        {hint}
      </p>
      {filter === "all" && dateScope !== "upcoming" && (
        <Link
          href="/scores?scope=upcoming&sport=all&filter=all"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-full
            bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
        >
          View upcoming slate
        </Link>
      )}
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
