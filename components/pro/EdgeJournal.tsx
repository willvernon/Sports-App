"use client";

import type { BetJournalStats } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

export function EdgeJournal({
  stats,
  className,
}: {
  stats: BetJournalStats;
  className?: string;
}) {
  return (
    <section
      aria-label="Betting journal"
      className={cn("space-y-3", className)}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile
          label="ROI"
          value={`${stats.roiPct >= 0 ? "+" : ""}${stats.roiPct.toFixed(1)}%`}
          good={stats.roiPct > 0}
          bad={stats.roiPct < 0}
        />
        <Tile
          label="Units"
          value={`${stats.unitsNet >= 0 ? "+" : ""}${stats.unitsNet.toFixed(1)}u`}
          good={stats.unitsNet > 0}
          bad={stats.unitsNet < 0}
        />
        <Tile
          label="Record"
          value={`${stats.wins}-${stats.losses}${stats.pushes ? `-${stats.pushes}` : ""}`}
        />
        <Tile
          label="Avg CLV"
          value={`${stats.avgClv >= 0 ? "+" : ""}${stats.avgClv.toFixed(2)}`}
          good={stats.avgClv > 0}
          bad={stats.avgClv < 0}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Breakdown
          title="By bet type"
          rows={stats.byType.map((r) => ({
            key: r.betType,
            label: r.betType,
            meta: `${r.bets} bets`,
            value: formatCurrency(r.net),
            roi: r.roiPct,
          }))}
        />
        <Breakdown
          title="By league"
          rows={stats.byLeague.map((r) => ({
            key: r.league,
            label: r.league,
            meta: `${r.bets} bets`,
            value: formatCurrency(r.net),
            roi: r.roiPct,
          }))}
        />
      </div>

      <p className="px-1 text-[10px] text-muted-foreground/80">
        CLV from open vs close on mock tickets · 1u = $100 stake baseline ·{" "}
        {stats.graded} graded / {stats.pending} pending
      </p>
    </section>
  );
}

function Tile({
  label,
  value,
  good,
  bad,
}: {
  label: string;
  value: string;
  good?: boolean;
  bad?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.05] px-3 py-3">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "mt-0.5 text-lg font-bold tabular-nums",
          good && "text-emerald-400",
          bad && "text-red-400"
        )}
      >
        {value}
      </div>
    </div>
  );
}

function Breakdown({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    key: string;
    label: string;
    meta: string;
    value: string;
    roi: number;
  }>;
}) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl bg-white/[0.04] px-4 py-6 text-center text-xs text-muted-foreground">
        No graded {title.toLowerCase()} yet.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white/[0.04] p-3">
      <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className="space-y-1">
        {rows.map((r) => (
          <div
            key={r.key}
            className="flex items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2"
          >
            <div>
              <div className="text-sm font-medium capitalize">{r.label}</div>
              <div className="text-[10px] text-muted-foreground">{r.meta}</div>
            </div>
            <div className="text-right">
              <div
                className={cn(
                  "text-sm font-bold tabular-nums",
                  r.roi > 0 && "text-emerald-400",
                  r.roi < 0 && "text-red-400"
                )}
              >
                {r.value}
              </div>
              <div className="text-[10px] tabular-nums text-muted-foreground">
                {r.roi >= 0 ? "+" : ""}
                {r.roi.toFixed(0)}% ROI
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
