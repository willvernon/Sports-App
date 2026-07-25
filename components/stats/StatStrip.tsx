"use client";

import type { RankedMetric } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StatStripProps {
  metrics: RankedMetric[];
  className?: string;
}

export function StatStrip({ metrics, className }: StatStripProps) {
  if (!metrics.length) return null;

  return (
    <section
      aria-label="Key stats"
      className={cn(
        "grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4",
        className
      )}
    >
      {metrics.map((m) => (
        <div key={m.label} className="rounded-2xl bg-white/[0.05] px-3 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {m.label}
            </div>
            {typeof m.rank === "number" && (
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                #{m.rank}
              </span>
            )}
          </div>
          <div className="mt-0.5 text-lg font-bold tabular-nums">{m.value}</div>
        </div>
      ))}
    </section>
  );
}
