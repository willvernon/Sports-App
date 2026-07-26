"use client";

import type { PlayerUsage } from "@/lib/types";
import { cn } from "@/lib/utils";

function Cell({
  label,
  value,
  suffix = "%",
}: {
  label: string;
  value?: number;
  suffix?: string;
}) {
  if (value === undefined) return null;
  return (
    <div className="rounded-xl bg-black/30 px-2.5 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="text-sm font-bold tabular-nums">
        {value}
        {suffix}
      </div>
    </div>
  );
}

export function UsagePanel({
  usage,
  className,
}: {
  usage: PlayerUsage;
  className?: string;
}) {
  return (
    <section
      aria-label="Usage and opportunity"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Usage & opportunity
        </h3>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          {usage.gamesSampled} GP sample
          {typeof usage.usageRank === "number" && (
            <>
              {" · "}#{usage.usageRank}
              {usage.usagePool ? `/${usage.usagePool}` : ""}
            </>
          )}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Cell label="Snap %" value={usage.snapPct} />
        <Cell label="Route %" value={usage.routePct} />
        <Cell label="Target share" value={usage.targetShare} />
        <Cell label="Carry share" value={usage.carryShare} />
        <Cell label="USG%" value={usage.usageRate} />
        <Cell label="TOP share" value={usage.timeOfPossShare} />
        <Cell
          label="RZ targets"
          value={usage.redZoneTargets}
          suffix=""
        />
        <Cell
          label="RZ carries"
          value={usage.redZoneCarries}
          suffix=""
        />
      </div>
    </section>
  );
}
