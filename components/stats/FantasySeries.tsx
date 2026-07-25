"use client";

import type { FantasySeasonSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FantasySeriesProps {
  summary: FantasySeasonSummary;
}

export function FantasySeries({ summary }: FantasySeriesProps) {
  const max = Math.max(
    ...summary.weekly.map((w) => Math.max(w.points, w.projected ?? 0)),
    1
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white/[0.05] px-3 py-3">
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Total
          </div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">
            {summary.totalPoints.toFixed(1)}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] px-3 py-3">
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Avg
          </div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">
            {summary.avgPoints.toFixed(1)}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] px-3 py-3">
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Games
          </div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">
            {summary.gamesPlayed}
          </div>
        </div>
      </div>

      {summary.onRoster && (
        <p className="px-1 text-xs text-muted-foreground">
          On your fantasy roster · projection vs actual below
        </p>
      )}

      <div className="rounded-2xl bg-white/[0.05] px-3 py-4">
        <div className="mb-3 flex items-center justify-between text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          <span>Weekly FPTS</span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" /> Actual
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-white/30" /> Proj
            </span>
          </span>
        </div>
        <div className="flex h-28 items-end gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {summary.weekly.map((w) => (
            <div
              key={w.week}
              className="flex min-w-[28px] flex-1 flex-col items-center gap-1"
            >
              <div className="relative flex h-24 w-full items-end justify-center gap-0.5">
                {typeof w.projected === "number" && (
                  <div
                    className="w-1.5 rounded-t bg-white/25"
                    style={{ height: `${(w.projected / max) * 100}%` }}
                    title={`Proj ${w.projected}`}
                  />
                )}
                <div
                  className={cn(
                    "w-2 rounded-t bg-primary",
                    w.points >= (w.projected ?? 0) && "bg-green-400"
                  )}
                  style={{ height: `${(w.points / max) * 100}%` }}
                  title={`${w.points}`}
                />
              </div>
              <span className="text-[9px] text-muted-foreground">{w.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
