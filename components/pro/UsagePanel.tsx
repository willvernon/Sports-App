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
  const cells = [
    { label: "Snap %", value: usage.snapPct },
    { label: "Route %", value: usage.routePct },
    { label: "Target share", value: usage.targetShare },
    { label: "Carry share", value: usage.carryShare },
    { label: "USG%", value: usage.usageRate },
    { label: "TOP share", value: usage.timeOfPossShare },
    {
      label: "RZ targets",
      value: usage.redZoneTargets,
      suffix: "" as const,
    },
    {
      label: "RZ carries",
      value: usage.redZoneCarries,
      suffix: "" as const,
    },
  ].filter((c) => c.value !== undefined);

  if (cells.length === 0) return null;

  return (
    <section
      aria-label="Usage and opportunity"
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Usage
        </h3>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          {usage.gamesSampled} GP
          {typeof usage.usageRank === "number" && (
            <>
              {" · "}#{usage.usageRank}
              {usage.usagePool ? `/${usage.usagePool}` : ""}
            </>
          )}
        </span>
      </div>
      <div
        className={cn(
          "grid gap-2",
          cells.length <= 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3"
        )}
      >
        {cells.map((c) => (
          <Cell
            key={c.label}
            label={c.label}
            value={c.value}
            suffix={c.suffix ?? "%"}
          />
        ))}
      </div>
    </section>
  );
}
