"use client";

import type { PlayerTrends } from "@/lib/types";
import { cn } from "@/lib/utils";

const FLAG_STYLES = {
  hot: "bg-emerald-500/15 text-emerald-300",
  cold: "bg-sky-500/15 text-sky-300",
  regression: "bg-amber-500/15 text-amber-300",
  breakout: "bg-white/10 text-muted-foreground",
} as const;

export function TrendsPanel({
  trends,
  className,
}: {
  trends: PlayerTrends;
  className?: string;
}) {
  const { l5VsSeason: l5 } = trends;
  const hasTrendLine = l5.l5 !== "—" || l5.season !== "—" || l5.delta !== "—";
  if (!hasTrendLine && trends.flags.length === 0) return null;

  return (
    <section
      aria-label="Trends"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Trends
      </h3>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-black/30 px-2.5 py-2">
          <div className="truncate text-[10px] uppercase text-muted-foreground">
            L5
          </div>
          <div className="text-sm font-bold tabular-nums">{l5.l5}</div>
        </div>
        <div className="rounded-xl bg-black/30 px-2.5 py-2">
          <div className="truncate text-[10px] uppercase text-muted-foreground">
            Season
          </div>
          <div className="text-sm font-bold tabular-nums">{l5.season}</div>
        </div>
        <div className="rounded-xl bg-black/30 px-2.5 py-2">
          <div className="text-[10px] uppercase text-muted-foreground">Δ</div>
          <div
            className={cn(
              "text-sm font-bold tabular-nums",
              l5.delta.startsWith("+") && !l5.delta.startsWith("+0")
                ? "text-[hsl(var(--above))]"
                : l5.delta.startsWith("-")
                  ? "text-[hsl(var(--below))]"
                  : undefined
            )}
          >
            {l5.delta}
          </div>
        </div>
      </div>
      <p className="mt-1.5 text-[10px] text-muted-foreground">{l5.label}</p>

      {typeof trends.expectedFpts === "number" &&
        typeof trends.actualFpts === "number" && (
          <p className="mt-2 text-xs text-muted-foreground">
            FPTS/G{" "}
            <span className="font-semibold text-foreground">
              {trends.actualFpts}
            </span>
            {" actual vs "}
            <span className="font-semibold text-foreground">
              {trends.expectedFpts}
            </span>
            {" expected"}
          </p>
        )}

      <div className="mt-2 space-y-1.5">
        {trends.flags.slice(0, 2).map((f) => (
          <div
            key={f.label}
            className={cn(
              "rounded-xl px-2.5 py-2 text-xs",
              FLAG_STYLES[f.kind]
            )}
          >
            <div className="font-semibold">{f.label}</div>
            <div className="mt-0.5 opacity-90">{f.detail}</div>
          </div>
        ))}
      </div>
    </section>
  );
}