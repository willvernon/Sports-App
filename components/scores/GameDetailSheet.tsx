"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Star } from "lucide-react";
import type { Game } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useGameDetails } from "@/lib/hooks/useGameDetails";
import { useGamePro } from "@/lib/hooks/usePro";
import { GameDetailHeader } from "@/components/scores/GameDetailHeader";
import { HeadToHeadCompare } from "@/components/scores/HeadToHeadCompare";
import { PlayerStats } from "@/components/scores/PlayerStats";
import { MarketBoardPanel } from "@/components/pro/MarketBoardPanel";
import { PlayByPlayStrip } from "@/components/pro/PlayByPlayStrip";
import { H2HSeriesPanel } from "@/components/pro/H2HSeriesPanel";
import { KeyMatchupsPanel } from "@/components/pro/KeyMatchupsPanel";

interface GameDetailSheetProps {
  game: Game | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isWatching?: boolean;
  onToggleWatch?: () => void;
}

/**
 * Game drill-in focused on stats + market context.
 * Personal bet logging is parked — markets stay as read-only board data.
 */
export function GameDetailSheet({
  game,
  open,
  onOpenChange,
  isWatching,
  onToggleWatch,
}: GameDetailSheetProps) {
  const resolvedGameId = open && game ? game.id : null;

  const {
    data: details,
    isLoading: detailsLoading,
    isError: detailsError,
  } = useGameDetails(resolvedGameId);

  const { data: pro } = useGamePro(resolvedGameId);

  if (!game) {
    return null;
  }

  const statsStatus = details?.header.status ?? game.status;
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
      game={game}
      isLoading={detailsLoading}
      gameStatus={statsStatus}
      errorMessage={statsErrorMessage}
    />
  );

  const markets = pro ? (
    <MarketBoardPanel markets={pro.markets} />
  ) : (
    <div className="rounded-2xl bg-white/[0.04] px-4 py-8 text-center text-sm text-muted-foreground">
      Loading markets…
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto lg:max-w-5xl xl:max-w-6xl">
        <DialogHeader>
          <div className="flex items-center justify-between pr-12">
            <DialogTitle>
              {game.away_team?.abbreviation ?? "Away"} @{" "}
              {game.home_team?.abbreviation ?? "Home"}
            </DialogTitle>
            <button
              type="button"
              aria-label={isWatching ? "Unwatch game" : "Watch game"}
              aria-pressed={Boolean(isWatching)}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatch?.();
              }}
              className="rounded-full p-2 transition-colors hover:bg-accent"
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
          </div>
        </DialogHeader>

        <GameDetailHeader
          game={game}
          details={details}
          onNavigateAway={() => onOpenChange(false)}
        />

        {/* Desktop: compare + intel | markets | box */}
        <div className="hidden lg:grid lg:grid-cols-3 lg:items-start lg:gap-5">
          <div className="space-y-4">
            <h3 className="px-1 text-sm font-semibold text-muted-foreground">
              Head-to-head
            </h3>
            {compare}
            {intel}
          </div>

          <div className="min-w-0 space-y-4">
            <h3 className="px-1 text-sm font-semibold text-muted-foreground">
              Markets
            </h3>
            {markets}
          </div>

          <div className="min-w-0 space-y-4">
            <h3 className="px-1 text-sm font-semibold text-muted-foreground">
              Box score
            </h3>
            {playerStats}
          </div>
        </div>

        {/* Mobile tabs */}
        <Tabs defaultValue="overview" className="w-full lg:hidden">
          <TabsList className="w-full">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="markets">Markets</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {compare}
            {intel}
          </TabsContent>

          <TabsContent value="markets" className="space-y-4">
            {markets}
          </TabsContent>

          <TabsContent value="stats" className="space-y-4">
            {playerStats}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
