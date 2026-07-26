"use client";

import type { H2HSeries } from "@/lib/types";
import { cn } from "@/lib/utils";

export function H2HSeriesPanel({
  series,
  className,
}: {
  series: H2HSeries;
  className?: string;
}) {
  return (
    <section
      aria-label="Head to head series"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          H2H · last {series.meetings.length}
        </h3>
        <div className="text-[11px] text-muted-foreground">
          Series {series.homeAbbr} {series.homeWins}–{series.awayWins}{" "}
          {series.awayAbbr}
          {series.homeAts ? ` · ATS ${series.homeAts}` : ""}
          {series.overUnder ? ` · O/U ${series.overUnder}` : ""}
        </div>
      </div>
      <div className="space-y-1">
        {series.meetings.map((m) => (
          <div
            key={`${m.date}-${m.homeAbbr}`}
            className="flex items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2 text-sm"
          >
            <div className="text-xs text-muted-foreground">{m.date}</div>
            <div className="min-w-0 flex-1 text-center font-medium">
              {m.awayAbbr} {m.awayScore} @ {m.homeAbbr} {m.homeScore}
            </div>
            <div className="flex gap-1 text-[10px]">
              {m.homeCovered !== undefined && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-semibold",
                    m.homeCovered
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-white/10 text-muted-foreground"
                  )}
                >
                  {m.homeCovered ? "Cover" : "No"}
                </span>
              )}
              {m.wentOver !== undefined && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-muted-foreground">
                  {m.wentOver ? "Over" : "Under"}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground/80">
        {series.sampleNote}
      </p>
    </section>
  );
}
