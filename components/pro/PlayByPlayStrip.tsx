"use client";

import type { PlayEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PlayByPlayStrip({
  events,
  className,
}: {
  events: PlayEvent[];
  className?: string;
}) {
  if (!events.length) {
    return (
      <div
        className={cn(
          "rounded-2xl bg-white/[0.04] px-4 py-8 text-center text-sm text-muted-foreground",
          className
        )}
      >
        No plays yet — game not started or feed unavailable.
      </div>
    );
  }

  return (
    <section
      aria-label="Play by play"
      className={cn("rounded-2xl bg-white/[0.04] p-3", className)}
    >
      <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Scoring / key plays
      </h3>
      <ol className="space-y-1">
        {events.map((e) => (
          <li
            key={e.id}
            className={cn(
              "flex gap-2 rounded-xl px-2.5 py-2",
              e.isScore ? "bg-primary/10" : "bg-black/20"
            )}
          >
            <div className="w-14 shrink-0 text-[10px] tabular-nums text-muted-foreground">
              <div>{e.quarter}</div>
              {e.clock && <div>{e.clock}</div>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-muted-foreground">
                {e.teamAbbr}
              </div>
              <div className="text-sm leading-snug">{e.summary}</div>
            </div>
            {typeof e.awayScore === "number" &&
              typeof e.homeScore === "number" && (
                <div className="shrink-0 text-xs font-bold tabular-nums">
                  {e.awayScore}–{e.homeScore}
                </div>
              )}
          </li>
        ))}
      </ol>
    </section>
  );
}
