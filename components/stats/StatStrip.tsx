"use client";

import type { RankedMetric } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  metricRankSummary,
  metricToneStyles,
} from "@/lib/utils/metricTone";

interface StatStripProps {
  metrics: RankedMetric[];
  /** Optional position label for rank tooltips, e.g. "QB". */
  position?: string;
  className?: string;
  /**
   * `tiles` — classic cards (team page).
   * `rank` — value + percentile bar so rank reads as a story, not a badge.
   */
  variant?: "tiles" | "rank";
}

export function StatStrip({
  metrics,
  position,
  className,
  variant = "tiles",
}: StatStripProps) {
  if (!metrics.length) return null;

  if (variant === "rank") {
    // Prefer even, scannable rows — avoid a lonely 2-tile second row on desktop.
    const n = metrics.length;
    const grid =
      n <= 2
        ? "grid-cols-2"
        : n === 3
          ? "grid-cols-3"
          : n === 4
            ? "grid-cols-2 sm:grid-cols-4"
            : n === 5
              ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              : n === 6
                ? "grid-cols-2 sm:grid-cols-3"
                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

    return (
      <section
        aria-label="Key stats"
        className={cn("grid gap-2", grid, className)}
      >
        {metrics.map((m) => {
          const tone = metricToneStyles(m.percentile);
          const summary = metricRankSummary(
            m.label,
            m.rank,
            m.poolSize,
            m.percentile,
            position
          );
          const pct =
            typeof m.percentile === "number"
              ? Math.max(4, Math.min(100, m.percentile))
              : null;

          return (
            <div
              key={m.label}
              className="rounded-2xl bg-white/[0.05] px-3 py-3"
              title={summary}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {m.label}
                </div>
                {typeof m.rank === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      !tone.color && "bg-white/10 text-muted-foreground"
                    )}
                    style={
                      tone.color
                        ? { background: tone.background, color: tone.color }
                        : undefined
                    }
                  >
                    #{m.rank}
                  </span>
                )}
              </div>
              <div
                className="mt-0.5 text-lg font-bold tabular-nums"
                style={tone.color ? { color: tone.color } : undefined}
              >
                {m.value}
              </div>
              {pct !== null && (
                <div
                  className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"
                  role="img"
                  aria-label={summary ?? `${m.label} percentile ${pct}`}
                >
                  <div
                    className="h-full rounded-full transition-[width]"
                    style={{
                      width: `${pct}%`,
                      background: tone.color ?? "hsl(var(--muted-foreground))",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </section>
    );
  }

  return (
    <section
      aria-label="Key stats"
      className={cn(
        "grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4",
        className
      )}
    >
      {metrics.map((m) => {
        const tone = metricToneStyles(m.percentile);
        const summary = metricRankSummary(
          m.label,
          m.rank,
          m.poolSize,
          m.percentile,
          position
        );

        return (
          <div
            key={m.label}
            className="rounded-2xl bg-white/[0.05] px-3 py-3"
            title={summary}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {m.label}
              </div>
              {typeof m.rank === "number" && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    !tone.color && "bg-white/10 text-muted-foreground"
                  )}
                  style={
                    tone.color
                      ? { background: tone.background, color: tone.color }
                      : undefined
                  }
                >
                  #{m.rank}
                </span>
              )}
            </div>
            <div
              className="mt-0.5 text-lg font-bold tabular-nums"
              style={tone.color ? { color: tone.color } : undefined}
            >
              {m.value}
            </div>
          </div>
        );
      })}
    </section>
  );
}
