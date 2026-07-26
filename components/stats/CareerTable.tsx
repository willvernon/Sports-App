"use client";

import type { PlayerCareerSeason, RankedMetric } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  metricRankSummary,
  metricToneStyles,
} from "@/lib/utils/metricTone";

interface CareerTableProps {
  seasons: PlayerCareerSeason[];
  position?: string;
  className?: string;
  emptyLabel?: string;
}

/**
 * Year-over-year career table — denser than stacked season cards and better
 * for scanning trend direction across years.
 */
export function CareerTable({
  seasons,
  position,
  className,
  emptyLabel = "No career seasons yet.",
}: CareerTableProps) {
  if (!seasons.length) {
    return (
      <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  // Column set from the most recent season; older years share labels.
  const columns = seasons[0]?.metrics.map((m) => m.label) ?? [];

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-2xl bg-white/[0.04]",
        className
      )}
    >
      <table className="w-full min-w-[420px] border-collapse">
        <thead>
          <tr className="border-b border-white/10">
            <th
              scope="col"
              className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              Year
            </th>
            <th
              scope="col"
              className="px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              Tm
            </th>
            <th
              scope="col"
              className="px-2 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              GP
            </th>
            {columns.map((col) => (
              <th
                key={col}
                scope="col"
                className="px-2 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {seasons.map((row) => {
            const byLabel = new Map(
              row.metrics.map((m) => [m.label, m] as const)
            );
            return (
              <tr
                key={row.season.id}
                className="border-b border-white/5 last:border-0"
              >
                <th
                  scope="row"
                  className="px-3 py-2.5 text-left text-sm font-semibold"
                >
                  {row.season.label}
                </th>
                <td className="px-2 py-2.5 text-xs text-muted-foreground">
                  {row.teamAbbr}
                </td>
                <td className="px-2 py-2.5 text-right text-sm tabular-nums text-muted-foreground">
                  {row.gamesPlayed}
                </td>
                {columns.map((col) => {
                  const metric: RankedMetric | undefined = byLabel.get(col);
                  if (!metric) {
                    return (
                      <td
                        key={col}
                        className="px-2 py-2.5 text-right text-sm text-muted-foreground"
                      >
                        —
                      </td>
                    );
                  }
                  const tone = metricToneStyles(metric.percentile);
                  const summary = metricRankSummary(
                    metric.label,
                    metric.rank,
                    metric.poolSize,
                    metric.percentile,
                    position
                  );
                  return (
                    <td
                      key={col}
                      className="px-2 py-2.5 text-right text-sm font-semibold tabular-nums"
                      style={tone.color ? { color: tone.color } : undefined}
                      title={summary}
                    >
                      {metric.value}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
