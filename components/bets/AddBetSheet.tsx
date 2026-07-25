"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { Game, BetType, Sportsbook, ParlayLeg } from "@/lib/types";
import { formatOdds } from "@/lib/utils";
import {
  calculatePotentialWin,
  calculateParlayOdds,
} from "@/lib/betting/calculations";
import { cn } from "@/lib/utils";
import { Edit2, X } from "lucide-react";
import { useCreateBet } from "@/lib/hooks/useBets";
import type { CreateBetInput } from "@/lib/data";

interface AddBetSheetProps {
  game: Game;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBetAdded?: () => void;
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

export function AddBetSheet({
  game,
  open,
  onOpenChange,
  onBetAdded,
}: AddBetSheetProps) {
  const createBet = useCreateBet();
  const [betType, setBetType] = useState<BetType>("moneyline");
  const [amount, setAmount] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<"home" | "away">("home");
  const [selectedSide, setSelectedSide] = useState<"over" | "under">("over");
  const [sportsbook, setSportsbook] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editable odds and lines
  const [customOdds, setCustomOdds] = useState<number | null>(null);
  const [customLine, setCustomLine] = useState<number | null>(null);
  const [isEditingOdds, setIsEditingOdds] = useState(false);
  const [isEditingLine, setIsEditingLine] = useState(false);

  // Prop bet fields
  const [propDescription, setPropDescription] = useState("");
  const [propTarget, setPropTarget] = useState("");
  const [propValue, setPropValue] = useState("");

  // Parlay fields
  const [parlayLegs, setParlayLegs] = useState<ParlayLeg[]>([]);

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    if (betType === "parlay") {
      alert("Parlay builder coming soon");
      return;
    }

    setIsSubmitting(true);
    try {
      const betData: CreateBetInput = {
        game_id: game.id,
        bet_type: betType,
        amount: parseFloat(amount),
        odds: -110,
      };

      if (sportsbook) {
        betData.sportsbook = sportsbook;
      }

      switch (betType) {
        case "moneyline":
          betData.team_id =
            selectedTeam === "home" ? game.home_team_id : game.away_team_id;
          betData.odds =
            customOdds ||
            (selectedTeam === "home"
              ? game.odds_home_ml || -110
              : game.odds_away_ml || -110);
          betData.description = `${
            selectedTeam === "home"
              ? game.home_team?.abbreviation
              : game.away_team?.abbreviation
          } ML`;
          break;

        case "spread":
          betData.team_id =
            selectedTeam === "home" ? game.home_team_id : game.away_team_id;
          betData.line =
            customLine ??
            (selectedTeam === "home"
              ? -(game.odds_spread || 0)
              : game.odds_spread || 0);
          betData.odds = customOdds || -110;
          betData.description = `${
            selectedTeam === "home"
              ? game.home_team?.abbreviation
              : game.away_team?.abbreviation
          } ${betData.line}`;
          break;

        case "total":
          betData.bet_side = selectedSide;
          betData.line = customLine ?? game.odds_total ?? 0;
          betData.odds = customOdds || -110;
          betData.description = `${selectedSide === "over" ? "Over" : "Under"} ${betData.line}`;
          break;

        case "prop":
          betData.prop_description = propDescription;
          betData.prop_target = propTarget;
          betData.prop_value = propValue ? parseFloat(propValue) : undefined;
          betData.odds = customOdds || -110;
          betData.description = propDescription;
          break;
      }

      await createBet.mutateAsync(betData);
      onBetAdded?.();
      onOpenChange(false);
      resetForm();
    } catch (error) {
      console.error("Error creating bet:", error);
      alert(error instanceof Error ? error.message : "Failed to create bet");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setAmount("");
    setCustomOdds(null);
    setCustomLine(null);
    setIsEditingOdds(false);
    setIsEditingLine(false);
    setPropDescription("");
    setPropTarget("");
    setPropValue("");
    setParlayLegs([]);
  };

  const getDisplayOdds = () => {
    if (customOdds !== null) return customOdds;

    switch (betType) {
      case "moneyline":
        return selectedTeam === "home"
          ? game.odds_home_ml || -110
          : game.odds_away_ml || -110;
      default:
        return -110;
    }
  };

  const getDisplayLine = () => {
    if (customLine !== null) return customLine;

    switch (betType) {
      case "spread":
        return selectedTeam === "home"
          ? -(game.odds_spread || 0)
          : game.odds_spread || 0;
      case "total":
        return game.odds_total || 0;
      default:
        return 0;
    }
  };

  const odds =
    betType === "parlay" && parlayLegs.length >= 2
      ? calculateParlayOdds(parlayLegs)
      : getDisplayOdds();
  const potentialWin = amount
    ? calculatePotentialWin(parseFloat(amount), odds)
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Bet</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Game Info */}
          <div className="border-b py-2 text-center">
            <div className="text-sm text-muted-foreground">
              {game.away_team?.abbreviation} @ {game.home_team?.abbreviation}
            </div>
          </div>

          {/* Sportsbook Selector (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="sportsbook">Sportsbook (Optional)</Label>
            <select
              id="sportsbook"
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

          {/* Bet Type Tabs */}
          <Tabs value={betType} onValueChange={(v) => setBetType(v as BetType)}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="moneyline" className="text-xs">
                ML
              </TabsTrigger>
              <TabsTrigger value="spread" className="text-xs">
                Spread
              </TabsTrigger>
              <TabsTrigger value="total" className="text-xs">
                Total
              </TabsTrigger>
              <TabsTrigger value="prop" className="text-xs">
                Prop
              </TabsTrigger>
              <TabsTrigger value="parlay" className="text-xs">
                Parlay
              </TabsTrigger>
            </TabsList>

            {/* Moneyline Tab */}
            <TabsContent value="moneyline" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedTeam("away")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedTeam === "away"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">
                    {game.away_team?.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {formatOdds(game.odds_away_ml || -110)}
                  </div>
                </button>

                <button
                  onClick={() => setSelectedTeam("home")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedTeam === "home"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">
                    {game.home_team?.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {formatOdds(game.odds_home_ml || -110)}
                  </div>
                </button>
              </div>

              {/* Editable Odds */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Odds</Label>
                  <button
                    onClick={() => setIsEditingOdds(!isEditingOdds)}
                    className="flex items-center gap-1 text-xs text-primary"
                  >
                    <Edit2 className="h-3 w-3" />
                    {isEditingOdds ? "Done" : "Edit"}
                  </button>
                </div>
                {isEditingOdds ? (
                  <Input
                    type="number"
                    placeholder="-110"
                    value={customOdds || ""}
                    onChange={(e) =>
                      setCustomOdds(
                        e.target.value ? parseInt(e.target.value) : null
                      )
                    }
                  />
                ) : (
                  <div
                    className="rounded-lg border bg-muted/30 p-3 text-center
                      font-semibold"
                  >
                    {formatOdds(getDisplayOdds())}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Spread Tab */}
            <TabsContent value="spread" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedTeam("away")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedTeam === "away"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">
                    {game.away_team?.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {game.odds_spread ? `+${game.odds_spread}` : "N/A"}
                  </div>
                </button>

                <button
                  onClick={() => setSelectedTeam("home")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedTeam === "home"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">
                    {game.home_team?.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {game.odds_spread ? `-${game.odds_spread}` : "N/A"}
                  </div>
                </button>
              </div>

              {/* Editable Line */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Spread Line</Label>
                  <button
                    onClick={() => setIsEditingLine(!isEditingLine)}
                    className="flex items-center gap-1 text-xs text-primary"
                  >
                    <Edit2 className="h-3 w-3" />
                    {isEditingLine ? "Done" : "Edit"}
                  </button>
                </div>
                {isEditingLine ? (
                  <Input
                    type="number"
                    step="0.5"
                    placeholder="0"
                    value={customLine || ""}
                    onChange={(e) =>
                      setCustomLine(
                        e.target.value ? parseFloat(e.target.value) : null
                      )
                    }
                  />
                ) : (
                  <div
                    className="rounded-lg border bg-muted/30 p-3 text-center
                      font-semibold"
                  >
                    {getDisplayLine() > 0 ? "+" : ""}
                    {getDisplayLine()}
                  </div>
                )}
              </div>

              {/* Editable Odds */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Odds</Label>
                  <button
                    onClick={() => setIsEditingOdds(!isEditingOdds)}
                    className="flex items-center gap-1 text-xs text-primary"
                  >
                    <Edit2 className="h-3 w-3" />
                    {isEditingOdds ? "Done" : "Edit"}
                  </button>
                </div>
                {isEditingOdds ? (
                  <Input
                    type="number"
                    placeholder="-110"
                    value={customOdds || ""}
                    onChange={(e) =>
                      setCustomOdds(
                        e.target.value ? parseInt(e.target.value) : null
                      )
                    }
                  />
                ) : (
                  <div
                    className="rounded-lg border bg-muted/30 p-3 text-center
                      font-semibold"
                  >
                    {formatOdds(getDisplayOdds())}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Total Tab */}
            <TabsContent value="total" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedSide("over")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedSide === "over"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">Over</div>
                  <div className="text-sm text-muted-foreground">
                    {game.odds_total || "N/A"}
                  </div>
                </button>

                <button
                  onClick={() => setSelectedSide("under")}
                  className={cn(
                    "min-h-[44px] rounded-lg border p-4 transition-colors",
                    selectedSide === "under"
                      ? "border-primary bg-primary/10"
                      : "hover:bg-accent"
                  )}
                >
                  <div className="font-semibold">Under</div>
                  <div className="text-sm text-muted-foreground">
                    {game.odds_total || "N/A"}
                  </div>
                </button>
              </div>

              {/* Editable Line */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Total Line</Label>
                  <button
                    onClick={() => setIsEditingLine(!isEditingLine)}
                    className="flex items-center gap-1 text-xs text-primary"
                  >
                    <Edit2 className="h-3 w-3" />
                    {isEditingLine ? "Done" : "Edit"}
                  </button>
                </div>
                {isEditingLine ? (
                  <Input
                    type="number"
                    step="0.5"
                    placeholder="0"
                    value={customLine || ""}
                    onChange={(e) =>
                      setCustomLine(
                        e.target.value ? parseFloat(e.target.value) : null
                      )
                    }
                  />
                ) : (
                  <div
                    className="rounded-lg border bg-muted/30 p-3 text-center
                      font-semibold"
                  >
                    {getDisplayLine()}
                  </div>
                )}
              </div>

              {/* Editable Odds */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Odds</Label>
                  <button
                    onClick={() => setIsEditingOdds(!isEditingOdds)}
                    className="flex items-center gap-1 text-xs text-primary"
                  >
                    <Edit2 className="h-3 w-3" />
                    {isEditingOdds ? "Done" : "Edit"}
                  </button>
                </div>
                {isEditingOdds ? (
                  <Input
                    type="number"
                    placeholder="-110"
                    value={customOdds || ""}
                    onChange={(e) =>
                      setCustomOdds(
                        e.target.value ? parseInt(e.target.value) : null
                      )
                    }
                  />
                ) : (
                  <div
                    className="rounded-lg border bg-muted/30 p-3 text-center
                      font-semibold"
                  >
                    {formatOdds(getDisplayOdds())}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Prop Tab */}
            <TabsContent value="prop" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prop-description">Description *</Label>
                <Input
                  id="prop-description"
                  placeholder="e.g., Patrick Mahomes Over 2.5 TD Passes"
                  value={propDescription}
                  onChange={(e) => setPropDescription(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prop-target">Player/Team (Optional)</Label>
                <Input
                  id="prop-target"
                  placeholder="e.g., Patrick Mahomes"
                  value={propTarget}
                  onChange={(e) => setPropTarget(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prop-value">Target Value (Optional)</Label>
                <Input
                  id="prop-value"
                  type="number"
                  step="0.5"
                  placeholder="e.g., 2.5"
                  value={propValue}
                  onChange={(e) => setPropValue(e.target.value)}
                />
              </div>

              {/* Editable Odds */}
              <div className="space-y-2">
                <Label htmlFor="prop-odds">Odds *</Label>
                <Input
                  id="prop-odds"
                  type="number"
                  placeholder="-110"
                  value={customOdds || ""}
                  onChange={(e) =>
                    setCustomOdds(
                      e.target.value ? parseInt(e.target.value) : null
                    )
                  }
                />
              </div>
            </TabsContent>

            {/* Parlay Tab */}
            <TabsContent value="parlay" className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Add multiple bets to create a parlay. All legs must win for the
                parlay to win.
              </div>

              {parlayLegs.length > 0 && (
                <div className="space-y-2">
                  {parlayLegs.map((leg, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg
                        border bg-muted/30 p-3"
                    >
                      <div className="text-sm">
                        <div className="font-medium">{leg.description}</div>
                        <div className="text-muted-foreground">
                          {formatOdds(leg.odds)}
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          setParlayLegs(
                            parlayLegs.filter((_, i) => i !== index)
                          )
                        }
                        className="rounded p-1 hover:bg-accent"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div
                className="rounded-lg border-2 border-dashed py-8 text-center"
              >
                <p className="mb-2 text-sm text-muted-foreground">
                  Parlay builder coming soon
                </p>
                <p className="text-xs text-muted-foreground">
                  For now, you can create individual bets
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Amount Input */}
          {betType !== "parlay" && (
            <div className="space-y-2">
              <Label htmlFor="amount">Bet Amount *</Label>
              <Input
                id="amount"
                type="number"
                placeholder="100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                step="1"
              />
            </div>
          )}

          {/* Potential Win Display */}
          {amount && parseFloat(amount) > 0 && betType !== "parlay" && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Bet Amount</span>
                <span className="font-medium">
                  ${parseFloat(amount).toFixed(2)}
                </span>
              </div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Potential Win</span>
                <span className="font-medium text-green-500">
                  +${potentialWin.toFixed(2)}
                </span>
              </div>
              <div
                className="mt-2 flex justify-between border-t pt-2
                  font-semibold"
              >
                <span>Total Payout</span>
                <span>${(parseFloat(amount) + potentialWin).toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={
              !amount ||
              parseFloat(amount) <= 0 ||
              isSubmitting ||
              (betType === "prop" && !propDescription) ||
              (betType === "parlay" && parlayLegs.length < 2)
            }
            className="min-h-[44px] w-full"
          >
            {isSubmitting ? "Placing Bet..." : "Place Bet"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
