"use client";

import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditBetSheet } from "@/components/bets/EditBetSheet";
import { SwipeableBetCard } from "@/components/bets/SwipeableBetCard";
import { useBets, useDeleteBet } from "@/lib/hooks/useBets";
import { getBetJournalStats, liveTicketFor } from "@/lib/hooks/usePro";
import { EdgeJournal } from "@/components/pro/EdgeJournal";
import { LiveCoverBar } from "@/components/pro/LiveCoverBar";
import { formatCurrency, formatOdds, formatDate } from "@/lib/utils";
import {
  calculateLiveResult,
  calculateTotalPL,
} from "@/lib/betting/calculations";
import { cn } from "@/lib/utils";
import type { UserBet, BetStatus } from "@/lib/types";
import { TrendingUp, ArrowRight } from "lucide-react";

type FilterType = "all" | "pending" | "won" | "lost" | "push";

export default function BetsPage() {
  const { data: betsData, isLoading, refetch } = useBets();
  const deleteBet = useDeleteBet();
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedBet, setSelectedBet] = useState<UserBet | null>(null);
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [betToDelete, setBetToDelete] = useState<UserBet | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const allBets = betsData?.bets || [];

  const activeBets = useMemo(
    () => allBets.filter((bet) => bet.status !== "cancelled"),
    [allBets]
  );

  const journal = useMemo(
    () => (activeBets.length ? getBetJournalStats(activeBets) : null),
    [activeBets]
  );

  const bets = useMemo(
    () =>
      activeBets.filter((bet) => {
        if (filter === "all") return true;
        return bet.status === filter;
      }),
    [activeBets, filter]
  );

  const totals = useMemo(() => calculateTotalPL(activeBets), [activeBets]);

  const handleBetClick = (bet: UserBet) => {
    setSelectedBet(bet);
    setShowEditSheet(true);
  };

  const handleBetUpdated = () => {
    refetch();
  };

  const handleBetDeleted = () => {
    refetch();
  };

  const handleDeleteClick = (bet: UserBet) => {
    setBetToDelete(bet);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!betToDelete) return;

    try {
      await deleteBet.mutateAsync(betToDelete.id);
      refetch();
      setShowDeleteConfirm(false);
      setBetToDelete(null);
    } catch (error) {
      console.error("Error deleting bet:", error);
      alert(error instanceof Error ? error.message : "Failed to delete bet");
    }
  };

  return (
    <>
      <AppShell width="wide">
        <h1 className="mb-6 text-2xl font-bold md:text-3xl">My Bets</h1>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <div className="card-gradient rounded-2xl p-4 shadow-lg">
            <div className="mb-1 text-sm text-muted-foreground">Total P/L</div>
            <div
              className={cn(
                "text-2xl font-bold",
                totals.total > 0
                  ? "text-green-500"
                  : totals.total < 0
                    ? "text-red-500"
                    : "text-foreground"
              )}
            >
              {totals.total > 0 ? "+" : ""}
              {formatCurrency(totals.total)}
            </div>
          </div>

          <div className="card-gradient rounded-2xl p-4 shadow-lg">
            <div className="mb-1 text-sm text-muted-foreground">Pending</div>
            <div className="text-2xl font-bold">
              {formatCurrency(totals.pending)}
            </div>
          </div>

          <div className="card-gradient rounded-2xl p-4 shadow-lg">
            <div className="mb-1 text-sm text-muted-foreground">Won</div>
            <div className="text-2xl font-bold text-green-500">
              +{formatCurrency(totals.won)}
            </div>
          </div>

          <div className="card-gradient rounded-2xl p-4 shadow-lg">
            <div className="mb-1 text-sm text-muted-foreground">Lost</div>
            <div className="text-2xl font-bold text-red-500">
              -{formatCurrency(totals.lost)}
            </div>
          </div>
        </div>

        {journal && activeBets.length > 0 && (
          <div className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
              Edge journal
            </h2>
            <EdgeJournal stats={journal} />
          </div>
        )}

        {/* Filter Tabs */}
        {activeBets.length > 0 && (
          <Tabs
            value={filter}
            onValueChange={(v) => setFilter(v as FilterType)}
            className="mb-6"
          >
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="won">Won</TabsTrigger>
              <TabsTrigger value="lost">Lost</TabsTrigger>
              <TabsTrigger value="push">Push</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* Bets List */}
        {isLoading ? (
          <div className="space-y-3 md:space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full md:h-40" />
            ))}
          </div>
        ) : bets.length === 0 && filter === "all" ? (
          // Empty State
          <div
            className="flex flex-col items-center justify-center py-16
              text-center md:py-24"
          >
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center
                rounded-full bg-primary/10 md:h-20 md:w-20"
            >
              <TrendingUp className="h-8 w-8 text-primary md:h-10 md:w-10" />
            </div>
            <h2 className="mb-2 text-xl font-bold md:text-2xl">
              Ready to track your bets?
            </h2>
            <p className="mb-6 max-w-md px-4 text-muted-foreground">
              Head over to the Scores tab, select any game, and add your first
              bet to get started!
            </p>
            <a
              href="/scores"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg
                bg-primary px-6 py-3 font-semibold text-primary-foreground
                transition-colors hover:bg-primary/90"
            >
              Go to Scores
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        ) : bets.length === 0 ? (
          // No bets for selected filter
          <div className="py-12 text-center md:py-16">
            <p className="text-muted-foreground">No {filter} bets</p>
          </div>
        ) : (
          <div className="space-y-3 md:space-y-4">
            {bets.map((bet) => {
              // Use swipeable card on mobile, regular card on desktop
              if (isMobile) {
                return (
                  <SwipeableBetCard
                    key={bet.id}
                    bet={bet}
                    onEdit={() => handleBetClick(bet)}
                    onDelete={() => handleDeleteClick(bet)}
                  />
                );
              }

              // Desktop view - regular clickable card
              const result = calculateLiveResult(bet, bet.game);
              const isPending = result.status === "pending";
              const isWinning = result.resultAmount > 0;
              const isPush = result.status === "push";
              const live =
                isPending && bet.game?.status === "live"
                  ? liveTicketFor(bet)
                  : null;

              return (
                <div
                  key={bet.id}
                  onClick={() => handleBetClick(bet)}
                  className="card-gradient cursor-pointer rounded-2xl p-4
                    shadow-lg transition-all hover:border-white/20
                    active:scale-[0.98] md:p-5"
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
                            <span className="text-xs text-muted-foreground">
                              •
                            </span>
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
                      <div className="font-medium">
                        {formatCurrency(bet.amount)}
                      </div>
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

                  {live && (
                    <div className="mt-3 border-t border-white/10 pt-3">
                      <LiveCoverBar state={live} />
                    </div>
                  )}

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
                            <div
                              key={index}
                              className="text-xs text-muted-foreground"
                            >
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
                        <span className="text-sm text-muted-foreground">
                          Result
                        </span>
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
              );
            })}
          </div>
        )}
      </AppShell>

      {/* Edit Bet Sheet */}
      <EditBetSheet
        bet={selectedBet}
        open={showEditSheet}
        onOpenChange={setShowEditSheet}
        onBetUpdated={handleBetUpdated}
        onBetDeleted={handleBetDeleted}
      />

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && betToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center
            bg-black/50 p-4"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border
              bg-background p-6 shadow-xl"
          >
            <h3 className="mb-2 text-lg font-bold">Delete Bet?</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              This action cannot be undone. The bet will be marked as cancelled.
            </p>
            <div className="flex gap-2">
              <button
                onClick={confirmDelete}
                className="min-h-[44px] flex-1 rounded-lg bg-red-600 py-3
                  font-semibold text-white transition-colors hover:bg-red-700"
              >
                Delete
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setBetToDelete(null);
                }}
                className="min-h-[44px] flex-1 rounded-lg bg-muted py-3
                  font-semibold transition-colors hover:bg-muted/80"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
