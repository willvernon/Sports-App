"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserBet, Sportsbook } from "@/lib/types";
import { formatOdds, formatCurrency } from "@/lib/utils";
import { calculatePotentialWin } from "@/lib/betting/calculations";
import { useUpdateBet, useDeleteBet } from "@/lib/hooks/useBets";
import { Trash2, Edit2 } from "lucide-react";

interface EditBetSheetProps {
  bet: UserBet | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBetUpdated?: () => void;
  onBetDeleted?: () => void;
}

const SPORTSBOOKS: Sportsbook[] = [
  "DraftKings",
  "FanDuel",
  "BetMGM",
  "Caesars",
  "PointsBet",
  "BetRivers",
  "Barstool",
  "WynnBET",
  "Unibet",
  "FOX Bet",
  "Other",
];

export function EditBetSheet({
  bet,
  open,
  onOpenChange,
  onBetUpdated,
  onBetDeleted,
}: EditBetSheetProps) {
  const updateBet = useUpdateBet();
  const deleteBet = useDeleteBet();
  const [amount, setAmount] = useState("");
  const [odds, setOdds] = useState("");
  const [line, setLine] = useState("");
  const [sportsbook, setSportsbook] = useState("");
  const [propDescription, setPropDescription] = useState("");
  const [propTarget, setPropTarget] = useState("");
  const [propValue, setPropValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (bet) {
      setAmount(bet.amount.toString());
      setOdds(bet.odds.toString());
      setLine(bet.line?.toString() || "");
      setSportsbook(bet.sportsbook || "");
      setPropDescription(bet.prop_description || "");
      setPropTarget(bet.prop_target || "");
      setPropValue(bet.prop_value?.toString() || "");
    }
  }, [bet]);

  if (!bet) return null;

  const handleUpdate = async () => {
    if (!amount || parseFloat(amount) <= 0) return;

    setIsSubmitting(true);
    try {
      await updateBet.mutateAsync({
        id: bet.id,
        input: {
          amount: parseFloat(amount),
          odds: parseInt(odds, 10),
          ...(sportsbook ? { sportsbook } : {}),
          ...(line ? { line: parseFloat(line) } : {}),
          ...(bet.bet_type === "prop"
            ? {
                description: propDescription,
              }
            : {}),
        },
      });

      onBetUpdated?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating bet:", error);
      alert(error instanceof Error ? error.message : "Failed to update bet");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setIsSubmitting(true);
    try {
      await deleteBet.mutateAsync(bet.id);
      onBetDeleted?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error deleting bet:", error);
      alert(error instanceof Error ? error.message : "Failed to delete bet");
    } finally {
      setIsSubmitting(false);
      setShowDeleteConfirm(false);
    }
  };

  const potentialWin =
    amount && odds
      ? calculatePotentialWin(parseFloat(amount), parseInt(odds))
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Bet</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Bet Info */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <div
              className="mb-1 text-xs uppercase tracking-wide
                text-muted-foreground"
            >
              {bet.bet_type}
            </div>
            {bet.game && (
              <div className="font-semibold">
                {bet.game.away_team?.abbreviation} @{" "}
                {bet.game.home_team?.abbreviation}
              </div>
            )}
            {bet.team && (
              <div className="text-sm text-muted-foreground">
                {bet.team.display_name}
              </div>
            )}
            {bet.bet_type === "prop" && bet.prop_description && (
              <div className="mt-1 text-sm">{bet.prop_description}</div>
            )}
          </div>

          {/* Sportsbook */}
          <div className="space-y-2">
            <Label htmlFor="edit-sportsbook">Sportsbook (Optional)</Label>
            <select
              id="edit-sportsbook"
              value={sportsbook}
              onChange={(e) => setSportsbook(e.target.value)}
              className="h-10 w-full rounded-md border border-input
                bg-background px-3 text-sm"
            >
              <option value="">Select sportsbook...</option>
              {SPORTSBOOKS.map((book) => (
                <option key={book} value={book}>
                  {book}
                </option>
              ))}
            </select>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="edit-amount">Bet Amount *</Label>
            <Input
              id="edit-amount"
              type="number"
              placeholder="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0"
              step="1"
            />
          </div>

          {/* Odds */}
          <div className="space-y-2">
            <Label htmlFor="edit-odds">Odds *</Label>
            <Input
              id="edit-odds"
              type="number"
              placeholder="-110"
              value={odds}
              onChange={(e) => setOdds(e.target.value)}
            />
          </div>

          {/* Line (for spread and total) */}
          {(bet.bet_type === "spread" || bet.bet_type === "total") && (
            <div className="space-y-2">
              <Label htmlFor="edit-line">
                {bet.bet_type === "spread" ? "Spread" : "Total"} Line
              </Label>
              <Input
                id="edit-line"
                type="number"
                step="0.5"
                placeholder="0"
                value={line}
                onChange={(e) => setLine(e.target.value)}
              />
            </div>
          )}

          {/* Prop Fields */}
          {bet.bet_type === "prop" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="edit-prop-description">Description</Label>
                <Input
                  id="edit-prop-description"
                  placeholder="e.g., Patrick Mahomes Over 2.5 TD Passes"
                  value={propDescription}
                  onChange={(e) => setPropDescription(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-prop-target">Player/Team</Label>
                <Input
                  id="edit-prop-target"
                  placeholder="e.g., Patrick Mahomes"
                  value={propTarget}
                  onChange={(e) => setPropTarget(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-prop-value">Target Value</Label>
                <Input
                  id="edit-prop-value"
                  type="number"
                  step="0.5"
                  placeholder="e.g., 2.5"
                  value={propValue}
                  onChange={(e) => setPropValue(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Potential Win Display */}
          {amount && odds && parseFloat(amount) > 0 && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Bet Amount</span>
                <span className="font-medium">
                  {formatCurrency(parseFloat(amount))}
                </span>
              </div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Odds</span>
                <span className="font-medium">
                  {formatOdds(parseInt(odds))}
                </span>
              </div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Potential Win</span>
                <span className="font-medium text-green-500">
                  +{formatCurrency(potentialWin)}
                </span>
              </div>
              <div
                className="mt-2 flex justify-between border-t pt-2
                  font-semibold"
              >
                <span>Total Payout</span>
                <span>{formatCurrency(parseFloat(amount) + potentialWin)}</span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleUpdate}
              disabled={
                !amount || parseFloat(amount) <= 0 || !odds || isSubmitting
              }
              className="min-h-[44px] flex-1"
            >
              {isSubmitting ? "Updating..." : "Update Bet"}
            </Button>

            <Button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSubmitting}
              variant="destructive"
              className="min-h-[44px] min-w-[44px]"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          {/* Delete Confirmation */}
          {showDeleteConfirm && (
            <div
              className="rounded-lg border-2 border-destructive
                bg-destructive/10 p-4"
            >
              <div className="mb-2 font-semibold">Delete this bet?</div>
              <div className="mb-3 text-sm text-muted-foreground">
                This action cannot be undone. The bet will be marked as
                cancelled.
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  variant="destructive"
                  className="min-h-[44px] flex-1"
                >
                  {isSubmitting ? "Deleting..." : "Yes, Delete"}
                </Button>
                <Button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isSubmitting}
                  variant="outline"
                  className="min-h-[44px] flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
