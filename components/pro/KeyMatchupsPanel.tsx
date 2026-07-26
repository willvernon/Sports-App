"use client";

import type { KeyMatchupRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export function KeyMatchupsPanel({
  rows,
  className,
}: {
  rows: KeyMatchupRow[];
  className?: string;
}) {
  if (!rows.length) return null;

  return (
    <section
      aria-label="Key matchups"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Key matchups
      </h3>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="rounded-xl bg-black/25 px-3 py-2.5">
            <div className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
              {r.label}
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
              <div
                className={cn(
                  "text-left",
                  r.edge === "left" && "text-[hsl(var(--above))]"
                )}
              >
                <div className="text-[10px] text-muted-foreground">
                  {r.leftName}
                </div>
                <div className="font-bold tabular-nums">{r.leftValue}</div>
              </div>
              <div className="text-[10px] font-bold uppercase text-muted-foreground">
                vs
              </div>
              <div
                className={cn(
                  "text-right",
                  r.edge === "right" && "text-[hsl(var(--above))]"
                )}
              >
                <div className="text-[10px] text-muted-foreground">
                  {r.rightName}
                </div>
                <div className="font-bold tabular-nums">{r.rightValue}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
