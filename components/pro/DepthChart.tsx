"use client";

import Link from "next/link";
import type { DepthChartGroup } from "@/lib/types";
import { cn } from "@/lib/utils";
import { InjuryBadge } from "@/components/pro/InjuryBadge";

export function DepthChart({
  groups,
  className,
}: {
  groups: DepthChartGroup[];
  className?: string;
}) {
  if (!groups.length) {
    return (
      <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
        Depth chart unavailable.
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {groups.map((g) => (
        <section
          key={g.position}
          aria-label={`${g.position} depth`}
          className="rounded-2xl bg-white/[0.04] p-3"
        >
          <h3 className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {g.position}
          </h3>
          <div className="space-y-1">
            {g.slots.map((s) => (
              <Link
                key={s.playerId}
                href={`/players/${s.playerId}`}
                className="flex min-h-[48px] items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold tabular-nums">
                  {s.depth}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">
                      {s.name}
                    </span>
                    {s.injury && <InjuryBadge status={s.injury} />}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {s.jersey ? `#${s.jersey}` : ""}
                    {typeof s.projectedSnapPct === "number"
                      ? ` · ~${s.projectedSnapPct}% snaps`
                      : ""}
                    {typeof s.snapIfStarterOut === "number" && s.depth > 1
                      ? ` · ~${s.snapIfStarterOut}% if #1 out`
                      : ""}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
