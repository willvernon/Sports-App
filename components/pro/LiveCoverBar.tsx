"use client";

import type { LiveTicketState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LiveCoverBar({
  state,
  className,
}: {
  state: LiveTicketState;
  className?: string;
}) {
  const tone =
    state.coverIfNow === 1
      ? "text-emerald-400 bg-emerald-500/15"
      : state.coverIfNow === -1
        ? "text-red-400 bg-red-500/15"
        : "text-muted-foreground bg-white/10";

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
            tone
          )}
        >
          {state.label}
        </span>
        {typeof state.cashProbability === "number" && (
          <span className="text-[10px] tabular-nums text-muted-foreground">
            ~{Math.round(state.cashProbability)}% cash
          </span>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">{state.detail}</p>
      {typeof state.cashProbability === "number" && (
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className={cn(
              "h-full rounded-full",
              state.coverIfNow === 1
                ? "bg-emerald-400"
                : state.coverIfNow === -1
                  ? "bg-red-400"
                  : "bg-white/40"
            )}
            style={{
              width: `${Math.max(4, Math.min(100, state.cashProbability))}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
