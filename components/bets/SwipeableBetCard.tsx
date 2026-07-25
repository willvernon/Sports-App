"use client";

import { useState, useRef } from "react";
import type { UserBet } from "@/lib/types";
import { formatCurrency, formatOdds, formatDate, cn } from "@/lib/utils";
import { calculateLiveResult } from "@/lib/betting/calculations";
import { Edit2, Trash2 } from "lucide-react";

interface SwipeableBetCardProps {
  bet: UserBet;
  onEdit: () => void;
  onDelete: () => void;
}

export function SwipeableBetCard({
  bet,
  onEdit,
  onDelete,
}: SwipeableBetCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const currentXRef = useRef(0);

  const result = calculateLiveResult(bet, bet.game);
  const isPending = result.status === "pending";
  const isWinning = result.resultAmount > 0;
  const isPush = result.status === "push";

  const handleTouchStart = (e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    currentXRef.current = offsetX;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    const currentX = e.touches[0].clientX;
    const diff = currentX - startXRef.current;
    const newOffset = currentXRef.current + diff;

    // Limit swipe to left only, max -160px to show both buttons
    if (newOffset <= 0 && newOffset >= -160) {
      setOffsetX(newOffset);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);

    // Snap to open or closed position
    if (offsetX < -40) {
      setOffsetX(-160); // Show action buttons
    } else {
      setOffsetX(0); // Close
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    // Only trigger edit if not swiped open
    if (offsetX === 0) {
      onEdit();
    } else {
      // Close if open
      e.stopPropagation();
      setOffsetX(0);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOffsetX(0);
    onEdit();
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOffsetX(0);
    onDelete();
  };

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-lg">
      {/* Action Buttons (behind the card) */}
      <div className="absolute inset-0 flex items-stretch justify-end">
        <button
          onClick={handleEditClick}
          className="flex w-20 items-center justify-center bg-blue-600
            transition-colors hover:bg-blue-700"
        >
          <Edit2 className="h-5 w-5 text-white" />
        </button>
        <button
          onClick={handleDeleteClick}
          className="flex w-20 items-center justify-center bg-red-600
            transition-colors hover:bg-red-700"
        >
          <Trash2 className="h-5 w-5 text-white" />
        </button>
      </div>

      {/* Swipeable Card */}
      <div
        className="card-gradient relative cursor-pointer p-4 transition-all
          hover:border-white/20 active:scale-[0.98] md:p-5"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? "none" : "transform 0.3s ease-out",
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
      >
        {/* Header */}
        <div className="mb-3 flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <div
                className="text-xs uppercase tracking-wide
                  text-muted-foreground"
              >
                {bet.bet_type}
              </div>
              {bet.sportsbook && (
                <>
                  <span className="text-xs text-muted-foreground">•</span>
                  <div className="text-xs text-muted-foreground">
                    {bet.sportsbook}
                  </div>
                </>
              )}
            </div>
            <div className="truncate text-lg font-semibold">
              {bet.bet_type === "prop" && bet.prop_description
                ? bet.prop_description
                : bet.team?.abbreviation || bet.description || "Bet"}
            </div>
          </div>
          <div
            className={cn(
              `ml-2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs
              font-semibold`,
              isPending && "bg-yellow-500/20 text-yellow-500",
              isPush && "bg-gray-500/20 text-gray-500",
              isWinning &&
                !isPending &&
                !isPush &&
                "bg-green-500/20 text-green-500",
              !isPending &&
                !isWinning &&
                !isPush &&
                "bg-red-500/20 text-red-500"
            )}
          >
            {result.status.toUpperCase()}
          </div>
        </div>

        {/* Game Info */}
        {bet.game && (
          <div className="mb-3 text-sm text-muted-foreground">
            {bet.game.away_team?.abbreviation} @{" "}
            {bet.game.home_team?.abbreviation}
            <span className="mx-2">•</span>
            {formatDate(bet.game.scheduled_date)}
          </div>
        )}

        {/* Bet Details */}
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Amount</div>
            <div className="font-medium">{formatCurrency(bet.amount)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Odds</div>
            <div className="font-medium">{formatOdds(bet.odds)}</div>
          </div>
          {bet.line && (
            <div>
              <div className="text-muted-foreground">Line</div>
              <div className="font-medium">
                {bet.bet_type === "spread" && bet.line > 0 ? "+" : ""}
                {bet.line}
              </div>
            </div>
          )}
        </div>

        {/* Parlay Legs */}
        {bet.bet_type === "parlay" &&
          bet.parlay_bets &&
          bet.parlay_bets.length > 0 && (
            <div className="mt-3 border-t border-border/50 pt-3">
              <div className="mb-2 text-xs text-muted-foreground">
                {bet.parlay_bets.length} Legs
              </div>
              <div className="space-y-1">
                {bet.parlay_bets.slice(0, 2).map((leg, index) => (
                  <div key={index} className="text-xs text-muted-foreground">
                    • {leg.description}
                  </div>
                ))}
                {bet.parlay_bets.length > 2 && (
                  <div className="text-xs text-muted-foreground">
                    + {bet.parlay_bets.length - 2} more
                  </div>
                )}
              </div>
            </div>
          )}

        {/* Result */}
        {!isPending && (
          <div className="mt-3 border-t border-border/50 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Result</span>
              <span
                className={cn(
                  "text-lg font-semibold",
                  isPush && "text-muted-foreground",
                  isWinning && !isPush && "text-green-500",
                  !isWinning && !isPush && "text-red-500"
                )}
              >
                {isPush ? (
                  "Push"
                ) : (
                  <>
                    {isWinning ? "+" : ""}
                    {formatCurrency(result.resultAmount)}
                  </>
                )}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
