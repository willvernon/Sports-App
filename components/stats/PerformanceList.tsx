"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

export interface PerformanceLike {
  id: string;
  date: string;
  opponentAbbr: string;
  homeAway: "home" | "away";
  teamScore: number;
  oppScore: number;
  won: boolean;
  primaryLine: string;
  stats: Record<string, string | number>;
  tags?: string[];
  fantasyPoints?: number;
}

interface PerformanceListProps {
  items: PerformanceLike[];
  emptyLabel?: string;
  /**
   * Dense row layout for desktop dashboards. Mobile still gets the same
   * scannable rows — cards were burning too much height for a full log.
   */
  compact?: boolean;
}

export function PerformanceList({
  items,
  emptyLabel = "No games yet.",
  compact = false,
}: PerformanceListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!items.length) {
    return (
      <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className={cn("space-y-1.5", compact && "space-y-1")}>
      {items.map((perf) => {
        const expanded = expandedId === perf.id;
        const vs = perf.homeAway === "home" ? "vs" : "@";
        return (
          <button
            key={perf.id}
            type="button"
            onClick={() =>
              setExpandedId((cur) => (cur === perf.id ? null : perf.id))
            }
            className={cn(
              "w-full rounded-2xl bg-white/[0.05] text-left transition-colors active:bg-white/[0.08]",
              compact ? "px-3 py-2.5" : "px-4 py-3.5"
            )}
          >
            {/*
              One scannable row: date · matchup · result · line · FPTS.
              Expand for the full box — same pattern mobile and desktop so
              nothing reflows into a second layout language.
            */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="tabular-nums">{formatDate(perf.date)}</span>
                  <span>
                    {vs} {perf.opponentAbbr}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      perf.won ? "text-green-400" : "text-red-400"
                    )}
                  >
                    {perf.won ? "W" : "L"} {perf.teamScore}-{perf.oppScore}
                  </span>
                </div>
                <div
                  className={cn(
                    "truncate font-semibold leading-snug",
                    compact ? "mt-0.5 text-[13px]" : "mt-1.5 text-sm"
                  )}
                >
                  {perf.primaryLine}
                </div>
                {!compact && (perf.tags?.length || typeof perf.fantasyPoints === "number") && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {typeof perf.fantasyPoints === "number" && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                        {perf.fantasyPoints.toFixed(1)} FPTS
                      </span>
                    )}
                    {(perf.tags ?? []).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {typeof perf.fantasyPoints === "number" && (
                <div
                  className={cn(
                    "shrink-0 text-right",
                    compact ? "min-w-[3rem]" : "min-w-[3.25rem]"
                  )}
                >
                  <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    FPTS
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {perf.fantasyPoints.toFixed(1)}
                  </div>
                </div>
              )}

              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                  expanded && "rotate-180"
                )}
              />
            </div>

            {expanded && (
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/5 pt-3 sm:grid-cols-4">
                {Object.entries(perf.stats).map(([key, value]) => (
                  <div key={key} className="rounded-xl bg-black/30 px-2 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {key.replace(/_/g, " ")}
                    </div>
                    <div className="text-sm font-semibold tabular-nums">
                      {value}
                    </div>
                  </div>
                ))}
                {(perf.tags ?? []).length > 0 && (
                  <div className="col-span-full flex flex-wrap gap-1.5 pt-1">
                    {(perf.tags ?? []).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
