"use client";

import { useState } from "react";
import type {
  BenchmarkedMetric,
  MetricGroup,
  SplitWindow,
  TeamBenchmarkSplit,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const WINDOW_LABELS: Record<SplitWindow, string> = {
  L3: "L3",
  L5: "L5",
  L10: "L10",
  season: "Season",
};

const GROUP_LABELS: Record<MetricGroup, string> = {
  offense: "Offense",
  defense: "Defense",
};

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

/**
 * How a team measures up against its league, split into offence and defence.
 *
 * Each row is a head-to-head: the team's number on the left, the league average
 * on the right, with a proportional bar between them — the same shape as the
 * game comparison bars, so there's one comparison idiom in the app rather than
 * two.
 *
 * Colour marks which side is better, accounting for direction: fewer points
 * allowed is a win for the defence, so the teal lands on the team's side even
 * though the number is lower. Rank and percentile carry the precision the bar
 * can't, because two close values produce a near-even split by design.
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
      <div className={cn("grid gap-4 lg:grid-cols-2", className)}>
        {[0, 1].map((i) => (
          <div key={i} className="h-72 animate-pulse rounded-2xl bg-white/[0.04]" />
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

  const groups: MetricGroup[] = ["offense", "defense"];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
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
                  "min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors",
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
          {active.games} {active.games === 1 ? "game" : "games"} · vs league
          average
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((group) => {
          const metrics = active.metrics.filter((m) => m.group === group);
          if (!metrics.length) return null;

          return (
            <section
              key={group}
              className="rounded-2xl bg-white/[0.04] p-3.5"
              aria-label={`${GROUP_LABELS[group]} compared to league average`}
            >
              <div className="mb-2.5 flex items-baseline justify-between border-b border-white/5 pb-2">
                <h3 className="text-[13px] font-bold uppercase tracking-wider text-foreground">
                  {GROUP_LABELS[group]}
                </h3>
                <div className="flex gap-6 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <span>Team</span>
                  <span>League</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {metrics.map((metric) => (
                  <BenchmarkRow key={metric.key} metric={metric} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function BenchmarkRow({ metric }: { metric: BenchmarkedMetric }) {
  const teamIsBetter = metric.percentile >= 50;

  /*
   * Proportional split of the two values, like the game comparison bars.
   * Magnitudes are shown honestly, which means two close numbers produce a
   * near-even bar — that's correct, and the rank badge beside it supplies the
   * separation the bar can't.
   */
  const total = Math.abs(metric.value) + Math.abs(metric.leagueAverage);
  const teamShare =
    total > 0 ? (Math.abs(metric.value) / total) * 100 : 50;

  const teamColor = teamIsBetter ? "hsl(var(--above))" : "hsl(var(--below))";
  const tint = teamIsBetter
    ? "hsl(var(--above) / 0.16)"
    : "hsl(var(--below) / 0.16)";

  const summary = `${metric.label}: team ${metric.display}, league average ${metric.leagueAverageDisplay}, rank ${metric.rank} of ${metric.teamsInLeague}, ${ordinal(Math.round(metric.percentile))} percentile`;

  return (
    <div title={summary}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span
            className="shrink-0 text-[14px] font-bold tabular-nums"
            style={{ color: teamColor }}
          >
            {metric.display}
          </span>
          <span
            className="shrink-0 rounded px-1 py-px text-[9.5px] font-bold tabular-nums"
            style={{ background: tint, color: teamColor }}
          >
            #{metric.rank}
          </span>
        </span>

        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {metric.short}
        </span>

        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-muted-foreground">
          {metric.leagueAverageDisplay}
        </span>
      </div>

      <div
        className="mt-1 flex h-1.5 gap-px overflow-hidden rounded-full"
        role="img"
        aria-label={summary}
      >
        <span
          className="h-full rounded-l-full transition-[width]"
          style={{ width: `${teamShare}%`, background: teamColor }}
        />
        <span
          className="h-full flex-1 rounded-r-full bg-white/20"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
