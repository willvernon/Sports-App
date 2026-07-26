"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Game, PlayerProfile } from "@/lib/types";
import { useCreateBet } from "@/lib/hooks/useBets";
import { calculatePotentialWin } from "@/lib/betting/calculations";

interface PlayerPropSheetProps {
  player: PlayerProfile;
  /** Prefer upcoming team games; fall back to any recent game id. */
  games: Game[];
  fallbackGameId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Lightweight prop logger from a player page — keeps the betting mission
 * one tap away without forcing a full game-detail detour.
 */
export function PlayerPropSheet({
  player,
  games,
  fallbackGameId,
  open,
  onOpenChange,
}: PlayerPropSheetProps) {
  const createBet = useCreateBet();
  const [amount, setAmount] = useState("25");
  const [odds, setOdds] = useState("-110");
  const [line, setLine] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const game = useMemo(() => {
    const upcoming = games.find(
      (g) => g.status === "scheduled" || g.status === "live"
    );
    if (upcoming) return upcoming;
    if (games[0]) return games[0];
    return null;
  }, [games]);

  const gameId = game?.id ?? fallbackGameId;

  useEffect(() => {
    if (!open) return;
    const primary = player.seasonStats.metrics[0];
    const hint = primary
      ? `${player.shortName} ${primary.label}`
      : `${player.shortName} prop`;
    setDescription(hint);
    setError(null);
  }, [open, player]);

  const oddsNum = parseInt(odds, 10);
  const amountNum = parseFloat(amount);
  const potential =
    Number.isFinite(oddsNum) && Number.isFinite(amountNum) && amountNum > 0
      ? calculatePotentialWin(amountNum, oddsNum)
      : null;

  const handleSubmit = async () => {
    if (!gameId) {
      setError("No game available to attach this prop to yet.");
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("Enter a stake amount.");
      return;
    }
    if (!Number.isFinite(oddsNum)) {
      setError("Enter American odds (e.g. -110).");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await createBet.mutateAsync({
        game_id: gameId,
        bet_type: "prop",
        team_id: player.teamId,
        amount: amountNum,
        odds: oddsNum,
        line: line ? parseFloat(line) : undefined,
        description: description || `${player.name} prop`,
        prop_description: description || `${player.name} prop`,
        prop_target: player.name,
        prop_value: line ? parseFloat(line) : undefined,
      });
      onOpenChange(false);
    } catch {
      setError("Could not save prop. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add prop · {player.shortName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 px-1 pb-2">
          <p className="text-xs text-muted-foreground">
            {game
              ? `Attached to ${game.away_team?.abbreviation ?? "AWAY"} @ ${
                  game.home_team?.abbreviation ?? "HOME"
                }`
              : fallbackGameId
                ? "Attached to a recent game on this player's log."
                : "Need a team game to log this prop against."}
          </p>

          <div className="space-y-2">
            <Label htmlFor="prop-desc">Prop</Label>
            <Input
              id="prop-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. P. Mahomes over 275.5 pass yds"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="prop-amount">Stake</Label>
              <Input
                id="prop-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prop-odds">Odds</Label>
              <Input
                id="prop-odds"
                value={odds}
                onChange={(e) => setOdds(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prop-line">Line</Label>
              <Input
                id="prop-line"
                inputMode="decimal"
                value={line}
                onChange={(e) => setLine(e.target.value)}
                placeholder="—"
              />
            </div>
          </div>

          {potential !== null && (
            <p className="text-xs text-muted-foreground">
              To win{" "}
              <span className="font-semibold text-foreground">
                ${potential.toFixed(2)}
              </span>
            </p>
          )}

          {error && (
            <p className="text-xs font-medium text-red-400" role="alert">
              {error}
            </p>
          )}

          <Button
            type="button"
            className="min-h-[44px] w-full"
            disabled={submitting || !gameId}
            onClick={handleSubmit}
          >
            {submitting ? "Saving…" : "Save prop"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
