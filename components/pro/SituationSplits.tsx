"use client";

import type { PlayerSituationSplits } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SituationSplits({
  splits,
  className,
}: {
  splits: PlayerSituationSplits;
  className?: string;
}) {
  return (
    <section
      aria-label="Situation splits"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Situation splits
      </h3>
      <div className="space-y-1">
        {splits.rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium">{row.label}</div>
              {row.detail && (
                <div className="text-[10px] text-muted-foreground">
                  {row.detail}
                </div>
              )}
            </div>
            <div className="shrink-0 text-sm font-bold tabular-nums">
              {row.value}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground/80">
        {splits.sampleNote}
      </p>
    </section>
  );
}
