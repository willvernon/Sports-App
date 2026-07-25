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
}

export function PerformanceList({
  items,
  emptyLabel = "No games yet.",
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
    <div className="space-y-2">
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
            className="w-full rounded-2xl bg-white/[0.05] px-4 py-3.5 text-left transition-colors active:bg-white/[0.08]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{formatDate(perf.date)}</span>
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
                <div className="mt-1.5 text-sm font-semibold leading-snug">
                  {perf.primaryLine}
                </div>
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
              </div>
              <ChevronDown
                className={cn(
                  "mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform",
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
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
