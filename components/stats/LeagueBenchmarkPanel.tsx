"use client";

import { useState } from "react";
import type { BenchmarkedMetric, SplitWindow, TeamBenchmarkSplit } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 1st, 2nd, 3rd, 43rd — not "43th". */
function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

const WINDOW_LABELS: Record<SplitWindow, string> = {
  L3: "L3",
  L5: "L5",
  L10: "L10",
  season: "Season",
};

/**
 * How a team measures up against its league.
 *
 * The bar diverges from a centre line that *is* the league average, so the
 * answer to "are they good at this" is the direction the bar points — no
 * reading required. Length is percentile rather than raw deviation, because
 * "+3 yards" and "+1 point" are not comparable quantities; scaling by
 * percentile is what lets six unlike metrics be scanned as one picture.
 *
 * Colour carries the same signal as direction (teal above, amber below) so the
 * chart stays readable in greyscale and for red-green colourblind viewers —
 * direction and hue are redundant encodings of the same fact, deliberately.
 */
export function LeagueBenchmarkPanel({
  splits,
  isLoading,
  className,
}: {
  splits: TeamBenchmarkSplit[];
  isLoading?: boolean;
  className?: string;
}) {
  const [window, setWindow] = useState<SplitWindow>("L5");
  const active = splits.find((s) => s.window === window) ?? splits[0];

  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />
        ))}
      </div>
    );
  }

  if (!active || active.metrics.length === 0) {
    return (
      <div
        className={cn(
          "rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground",
          className
        )}
      >
        Not enough games to compare against the league yet.
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-full bg-white/5 p-1">
          {splits.map((split) => {
            const isActive = split.window === active.window;
            return (
              <button
                key={split.window}
                type="button"
                aria-pressed={isActive}
                onClick={() => setWindow(split.window)}
                className={cn(
                  "min-h-[36px] rounded-full px-3 text-xs font-semibold transition-colors",
                  isActive
                    ? "bg-white text-black"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {WINDOW_LABELS[split.window]}
              </button>
            );
          })}
        </div>

        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
          {active.games} {active.games === 1 ? "game" : "games"}
        </span>
      </div>

      <div className="space-y-2.5 rounded-2xl bg-white/[0.04] p-3">
        {active.metrics.map((metric) => (
          <BenchmarkRow key={metric.key} metric={metric} />
        ))}

        {/* Names the centre line once, rather than on every row. */}
        <p className="border-t border-white/5 pt-2.5 text-center text-[10.5px] leading-relaxed text-muted-foreground">
          Bars diverge from the{" "}
          <span className="font-semibold text-foreground/70">league average</span>{" "}
          · length is percentile among {active.metrics[0]?.teamsInLeague ?? 0}{" "}
          teams
        </p>
      </div>
    </div>
  );
}

function BenchmarkRow({ metric }: { metric: BenchmarkedMetric }) {
  const isAbove = metric.percentile >= 50;

  // Half-width fill: 50th percentile = nothing, 0/100 = a full half.
  const magnitude = Math.abs(metric.percentile - 50) / 50;
  const widthPct = magnitude * 50;

  // Built explicitly rather than by string surgery: the alpha has to sit
  // outside the var() call, i.e. hsl(var(--above) / 0.16).
  const color = isAbove ? "hsl(var(--above))" : "hsl(var(--below))";
  const tint = isAbove
    ? "hsl(var(--above) / 0.16)"
    : "hsl(var(--below) / 0.16)";

  const summary = `${metric.label}: ${metric.display}, league average ${
    metric.leagueAverageDisplay
  }, rank ${metric.rank} of ${metric.teamsInLeague}`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 pb-1">
        <span className="truncate text-[12.5px] text-muted-foreground">
          {metric.label}
        </span>
        <span className="flex shrink-0 items-baseline gap-1.5">
          <span className="text-[14px] font-bold tabular-nums text-foreground">
            {metric.display}
          </span>
          <span
            className="rounded px-1 py-px text-[10px] font-bold tabular-nums"
            style={{ background: tint, color }}
          >
            #{metric.rank}
          </span>
        </span>
      </div>

      <div
        className="relative h-2 overflow-hidden rounded-full bg-white/[0.06]"
        role="img"
        aria-label={summary}
        title={summary}
      >
        {/* The centre line is the league average — the reference for every row. */}
        <span className="absolute left-1/2 top-0 z-10 h-full w-0.5 -translate-x-1/2 rounded-full bg-white/60" />
        <span
          className="absolute top-0 h-full rounded-full transition-[width]"
          style={{
            width: `${widthPct}%`,
            background: color,
            // Grow outward from the centre in the direction that means "better".
            ...(isAbove ? { left: "50%" } : { right: "50%" }),
          }}
        />
      </div>

      <div className="flex justify-between pt-1 text-[10px] tabular-nums text-muted-foreground">
        <span>lg avg {metric.leagueAverageDisplay}</span>
        <span>{ordinal(Math.round(metric.percentile))} pct</span>
      </div>
    </div>
  );
}
