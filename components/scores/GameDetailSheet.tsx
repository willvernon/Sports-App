"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Game } from "@/lib/types";
import { GameDetailView } from "@/components/scores/GameDetailView";

interface GameDetailSheetProps {
  game: Game | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isWatching?: boolean;
  onToggleWatch?: () => void;
}

/**
 * Optional modal wrapper around GameDetailView.
 * Primary entry is the /games/[id] route — prefer that for shareable links.
 */
export function GameDetailSheet({
  game,
  open,
  onOpenChange,
  isWatching,
  onToggleWatch,
}: GameDetailSheetProps) {
  if (!game) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto lg:max-w-5xl xl:max-w-6xl">
        <DialogHeader className="sr-only">
          <DialogTitle>
            {game.away_team?.abbreviation ?? "Away"} @{" "}
            {game.home_team?.abbreviation ?? "Home"}
          </DialogTitle>
        </DialogHeader>
        <GameDetailView
          game={game}
          isWatching={isWatching}
          onToggleWatch={onToggleWatch}
          onNavigateAway={() => onOpenChange(false)}
          variant="sheet"
        />
      </DialogContent>
    </Dialog>
  );
}
