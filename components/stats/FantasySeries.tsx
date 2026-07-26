"use client";

import type { FantasySeasonSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FantasySeriesProps {
  summary: FantasySeasonSummary;
}

function formatPts(n: number): string {
  // Whole numbers stay short; half-points keep one decimal.
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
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
        <div className="flex items-end gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {summary.weekly.map((w) => {
            const actualPct = Math.max((w.points / max) * 100, w.points > 0 ? 4 : 0);
            const projPct =
              typeof w.projected === "number"
                ? Math.max((w.projected / max) * 100, w.projected > 0 ? 4 : 0)
                : 0;

            return (
              <div
                key={w.week}
                className="flex min-w-[32px] flex-1 flex-col items-center gap-1"
              >
                {/* Label sits above the bar track so values stay readable. */}
                <span
                  className="text-[9px] font-semibold tabular-nums leading-none text-foreground"
                  title={
                    typeof w.projected === "number"
                      ? `Actual ${formatPts(w.points)} · Proj ${formatPts(w.projected)}`
                      : `Actual ${formatPts(w.points)}`
                  }
                >
                  {formatPts(w.points)}
                </span>
                <div className="flex h-24 w-full items-end justify-center gap-0.5">
                  {typeof w.projected === "number" && (
                    <div
                      className="w-1.5 rounded-t bg-white/25"
                      style={{ height: `${projPct}%` }}
                      title={`Proj ${formatPts(w.projected)}`}
                    />
                  )}
                  <div
                    className={cn(
                      "w-2.5 rounded-t bg-primary",
                      w.points >= (w.projected ?? 0) && "bg-green-400"
                    )}
                    style={{ height: `${actualPct}%` }}
                    title={`${formatPts(w.points)} FPTS`}
                  />
                </div>
                <span className="text-[9px] text-muted-foreground">{w.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
