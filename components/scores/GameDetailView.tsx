"use client";

import { Star } from "lucide-react";
import type { Game } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useGameDetails } from "@/lib/hooks/useGameDetails";
import { useGamePro } from "@/lib/hooks/usePro";
import { useProfile } from "@/lib/hooks/useProfile";
import { GameDetailHeader } from "@/components/scores/GameDetailHeader";
import { HeadToHeadCompare } from "@/components/scores/HeadToHeadCompare";
import { PlayerStats } from "@/components/scores/PlayerStats";
import { MarketBoardPanel } from "@/components/pro/MarketBoardPanel";
import { PlayByPlayStrip } from "@/components/pro/PlayByPlayStrip";
import { H2HSeriesPanel } from "@/components/pro/H2HSeriesPanel";
import { KeyMatchupsPanel } from "@/components/pro/KeyMatchupsPanel";

export interface GameDetailViewProps {
  game: Game;
  isWatching?: boolean;
  onToggleWatch?: () => void;
  /** Called before leaving for a team page (sheet close, etc.). */
  onNavigateAway?: () => void;
  /** Page chrome vs nested sheet — affects outer spacing only. */
  variant?: "page" | "sheet";
}

/**
 * Shared game drill-in: header, head-to-head, markets, box score.
 * Used by the /games/[id] route (primary) and the optional sheet wrapper.
 */
export function GameDetailView({
  game,
  isWatching,
  onToggleWatch,
  onNavigateAway,
  variant = "page",
}: GameDetailViewProps) {
  const {
    data: details,
    isLoading: detailsLoading,
    isError: detailsError,
  } = useGameDetails(game.id);

  const { data: pro, isLoading: proLoading } = useGamePro(game.id);
  const { profile } = useProfile();
  const timezone = profile?.timezone;

  // Prefer live detail status/clock when the summary is fresher than the card.
  const displayGame: Game = {
    ...game,
    status: details?.header.status ?? game.status,
    period: details?.header.period ?? game.period,
    clock: details?.header.clock ?? game.clock,
    possession: details?.header.possession ?? game.possession,
  };

  const statsStatus = displayGame.status;
  const statsAvailable = details?.statsAvailable;
  const statsErrorMessage = detailsError
    ? "Unable to load game details. Please try again."
    : undefined;

  const compare = (
    <HeadToHeadCompare
      rows={details?.compareStats ?? []}
      leftTeamAbbr={game.away_team?.abbreviation || "AWAY"}
      rightTeamAbbr={game.home_team?.abbreviation || "HOME"}
      leftTeamColor={game.away_team?.color}
      rightTeamColor={game.home_team?.color}
      leftTeamAltColor={game.away_team?.alternate_color}
      rightTeamAltColor={game.home_team?.alternate_color}
      isLoading={detailsLoading}
      gameStatus={statsStatus}
      statsAvailable={statsAvailable}
      errorMessage={statsErrorMessage}
    />
  );

  const playerStats = (
    <PlayerStats
      playerStats={details?.playerStats}
      game={displayGame}
      isLoading={detailsLoading}
      gameStatus={statsStatus}
      errorMessage={statsErrorMessage}
    />
  );

  const markets = pro ? (
    <MarketBoardPanel markets={pro.markets} />
  ) : proLoading ? (
    <div className="rounded-2xl bg-white/[0.04] px-4 py-8 text-center text-sm text-muted-foreground">
      Loading markets…
    </div>
  ) : (
    <div className="rounded-2xl bg-white/[0.04] px-4 py-8 text-center text-sm text-muted-foreground">
      Market board unavailable for this game.
    </div>
  );

  const intel = (
    <div className="space-y-4">
      {pro && <KeyMatchupsPanel rows={pro.keyMatchups} />}
      {pro && <H2HSeriesPanel series={pro.h2h} />}
      {pro && <PlayByPlayStrip events={pro.playByPlay} />}
    </div>
  );

  return (
    <div className={cn("space-y-5", variant === "page" && "pb-8")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {game.league}
          </p>
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
            {game.away_team?.abbreviation ?? "Away"} @{" "}
            {game.home_team?.abbreviation ?? "Home"}
          </h1>
        </div>
        {onToggleWatch && (
          <button
            type="button"
            aria-label={isWatching ? "Unwatch game" : "Watch game"}
            aria-pressed={Boolean(isWatching)}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatch();
            }}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent"
          >
            <Star
              className={cn(
                "h-5 w-5",
                isWatching
                  ? "fill-yellow-500 text-yellow-500"
                  : "text-muted-foreground"
              )}
            />
          </button>
        )}
      </div>

      <GameDetailHeader
        game={displayGame}
        details={details}
        onNavigateAway={onNavigateAway}
        timezone={timezone}
      />

      {/* Desktop: compare + intel | markets | box */}
      <div className="hidden lg:grid lg:grid-cols-3 lg:items-start lg:gap-5">
        <div className="space-y-4">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Head-to-head
          </h2>
          {compare}
          {intel}
        </div>

        <div className="min-w-0 space-y-4">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Markets
          </h2>
          {markets}
        </div>

        <div className="min-w-0 space-y-4">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Box score
          </h2>
          {playerStats}
        </div>
      </div>

      {/* Mobile / tablet: stacked sections — no modal tabs that hide content */}
      <div className="space-y-6 lg:hidden">
        <section className="space-y-3">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Head-to-head
          </h2>
          {compare}
        </section>
        <section className="space-y-3">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Markets
          </h2>
          {markets}
        </section>
        <section className="space-y-3">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            Box score
          </h2>
          {playerStats}
        </section>
        {pro && (
          <section className="space-y-3">
            <h2 className="px-1 text-sm font-semibold text-muted-foreground">
              Matchup intel
            </h2>
            {intel}
          </section>
        )}
      </div>
    </div>
  );
}
