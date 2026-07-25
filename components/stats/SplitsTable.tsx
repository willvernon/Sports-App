"use client";

import { useMemo, useState } from "react";
import type { SplitContext, SplitWindow, StatSplit } from "@/lib/types";
import { cn } from "@/lib/utils";

const WINDOWS: SplitWindow[] = ["L3", "L5", "L10", "season"];
const CONTEXTS: { value: SplitContext; label: string }[] = [
  { value: "all", label: "All" },
  { value: "home", label: "Home" },
  { value: "away", label: "Away" },
];

interface SplitsTableProps {
  splits: StatSplit[];
}

export function SplitsTable({ splits }: SplitsTableProps) {
  const [window, setWindow] = useState<SplitWindow>("L5");
  const [context, setContext] = useState<SplitContext>("all");

  const active = useMemo(
    () =>
      splits.find((s) => s.window === window && s.context === context) ?? null,
    [splits, window, context]
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {WINDOWS.map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setWindow(w)}
            className={cn(
              "min-h-[36px] shrink-0 rounded-full px-3 text-xs font-semibold",
              window === w
                ? "bg-white/15 text-foreground"
                : "bg-white/5 text-muted-foreground"
            )}
          >
            {w === "season" ? "Season" : w}
          </button>
        ))}
      </div>
      <div className="flex gap-1">
        {CONTEXTS.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setContext(c.value)}
            className={cn(
              "min-h-[36px] flex-1 rounded-full px-3 text-xs font-semibold",
              context === c.value
                ? "bg-white/15 text-foreground"
                : "bg-white/5 text-muted-foreground"
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {!active || active.games === 0 ? (
        <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
          No games in this split.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {active.rows.map((row) => (
            <div
              key={row.label}
              className="rounded-2xl bg-white/[0.05] px-3 py-3"
            >
              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {row.label}
              </div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
