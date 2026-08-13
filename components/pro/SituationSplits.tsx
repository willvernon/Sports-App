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
  if (!splits.rows.length) return null;

  return (
    <section
      aria-label="Situation splits"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Situation splits
      </h3>
      {/* Dense 2-col grid scans faster than a tall single column. */}
      <div className="grid grid-cols-2 gap-1.5">
        {splits.rows.map((row) => (
          <div
            key={row.label}
            className="rounded-xl bg-black/25 px-2.5 py-2"
          >
            <div className="text-[10px] font-medium text-muted-foreground">
              {row.label}
              {row.detail ? (
                <span className="font-normal opacity-80"> · {row.detail}</span>
              ) : null}
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums">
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
