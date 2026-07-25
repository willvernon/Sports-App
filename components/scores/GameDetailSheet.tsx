"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Star, Plus } from "lucide-react";
import type { Game } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AddBetSheet } from "@/components/bets/AddBetSheet";
import { useGameDetails } from "@/lib/hooks/useGameDetails";
import { GameDetailHeader } from "@/components/scores/GameDetailHeader";
import { HeadToHeadCompare } from "@/components/scores/HeadToHeadCompare";
import { PlayerStats } from "@/components/scores/PlayerStats";

interface GameDetailSheetProps {
  game: Game | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isWatching?: boolean;
  onToggleWatch?: () => void;
}

export function GameDetailSheet({
  game,
  open,
  onOpenChange,
  isWatching,
  onToggleWatch,
}: GameDetailSheetProps) {
  const [showAddBet, setShowAddBet] = useState(false);

  const resolvedGameId = open && game ? game.id : null;

  const {
    data: details,
    isLoading: detailsLoading,
    isError: detailsError,
  } = useGameDetails(resolvedGameId);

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

  const addBetButton = (
    <Button onClick={() => setShowAddBet(true)} className="min-h-[44px] w-full">
      <Plus className="mr-2 h-4 w-4" />
      Add Bet
    </Button>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/*
          Grows with the screen instead of staying a phone-width modal on a
          desktop. At lg there is room to drop the tabs entirely and show the
          comparison and the box score side by side, which is the whole point:
          on a big screen nobody should have to toggle to see both.
        */}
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

          {/* Desktop: everything at once, no tabs. */}
          <div className="hidden lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
            <div className="space-y-4">
              <h3 className="px-1 text-sm font-semibold text-muted-foreground">
                Head-to-head
              </h3>
              {compare}
              {addBetButton}
            </div>

            <div className="min-w-0 space-y-4">
              <h3 className="px-1 text-sm font-semibold text-muted-foreground">
                Box score
              </h3>
              {playerStats}
            </div>
          </div>

          {/* Mobile: tabs, because there genuinely isn't room. */}
          <Tabs defaultValue="overview" className="w-full lg:hidden">
            <TabsList className="w-full">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="stats">Stats</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              {compare}
              {addBetButton}
            </TabsContent>

            <TabsContent value="stats" className="space-y-4">
              {playerStats}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {showAddBet && (
        <AddBetSheet
          game={game}
          open={showAddBet}
          onOpenChange={setShowAddBet}
          onBetAdded={() => {
            setShowAddBet(false);
            onOpenChange(false);
          }}
        />
      )}
    </>
  );
}
