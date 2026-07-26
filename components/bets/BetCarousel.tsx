"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, ChevronDown } from "lucide-react";
import type { UserBet } from "@/lib/types";
import { formatCurrency, formatOdds } from "@/lib/utils";
import { calculateLiveResult } from "@/lib/betting/calculations";
import { liveTicketFor } from "@/lib/hooks/usePro";
import { LiveCoverBar } from "@/components/pro/LiveCoverBar";
import { cn } from "@/lib/utils";

interface BetCarouselProps {
  bets: UserBet[];
}

export function BetCarousel({ bets }: BetCarouselProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (bets.length === 0) {
    return null;
  }

  return (
    <div className="bg-black">
      <div className="container px-4 md:px-6">
        {/* Header - Mobile collapsible */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex w-full items-center justify-between py-3 md:hidden"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Active Bets</h2>
            <span
              className="rounded-full bg-muted px-2 py-0.5 text-xs
                text-muted-foreground"
            >
              {bets.length}
            </span>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              isExpanded && "rotate-180"
            )}
          />
        </button>

        {/* Desktop header */}
        <div className="hidden items-center gap-2 py-3 md:flex">
          <h2 className="text-sm font-semibold">Active Bets</h2>
          <span
            className="rounded-full bg-muted px-2 py-0.5 text-xs
              text-muted-foreground"
          >
            {bets.length}
          </span>
        </div>

        {/* Bets carousel */}
        <div className={cn("pb-4", !isExpanded && "hidden md:block")}>
          <div className="hide-scrollbar flex snap-x gap-3 overflow-x-auto">
            {bets.map((bet) => (
              <BetCard key={bet.id} bet={bet} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BetCard({ bet }: { bet: UserBet }) {
  const result = calculateLiveResult(bet, bet.game);
  const isPending = result.status === "pending";
  const isWinning = result.resultAmount > 0;
  const isLosing = result.resultAmount < 0;
  const live = isPending ? liveTicketFor(bet) : null;

  return (
    <div
      className="card-gradient min-w-[280px] snap-center rounded-2xl p-4
        shadow-lg md:min-w-[320px]"
    >
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            {bet.bet_type}
          </div>
          <div className="mt-1 text-base font-semibold">
            {bet.team?.abbreviation || bet.description}
          </div>
        </div>
        <div
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            isPending && "bg-yellow-500/20 text-yellow-500",
            isWinning && "bg-green-500/20 text-green-500",
            isLosing && "bg-red-500/20 text-red-500"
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
          {bet.game.status === "live" && (
            <span className="ml-2 text-red-500">• LIVE</span>
          )}
        </div>
      )}

      {/* Bet Details */}
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Amount</span>
          <span className="font-medium">{formatCurrency(bet.amount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Odds</span>
          <span className="font-medium">{formatOdds(bet.odds)}</span>
        </div>
        {bet.line && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Line</span>
            <span className="font-medium">
              {bet.bet_type === "spread" && bet.line > 0 ? "+" : ""}
              {bet.line}
            </span>
          </div>
        )}
      </div>

      {live && bet.game?.status === "live" && (
        <div className="mt-3 border-t border-white/10 pt-3">
          <LiveCoverBar state={live} />
        </div>
      )}

      {/* Result */}
      {!isPending && (
        <div className="mt-3 border-t pt-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Result</span>
            <div className="flex items-center gap-1">
              {isWinning ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span
                className={cn(
                  "font-semibold",
                  isWinning ? "text-green-500" : "text-red-500"
                )}
              >
                {isWinning ? "+" : ""}
                {formatCurrency(result.resultAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
