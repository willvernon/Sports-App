"use client";

import type { SportEvent } from "@/lib/types";
import { StarIcon } from "./icons";
import { usePreferences } from "./PreferencesProvider";

/** One-time Watching toggle for a specific game (not a lasting team follow). */
export function WatchGameButton({ event }: { event: SportEvent }) {
  const { toggleWatch, isWatching } = usePreferences();
  const watching = isWatching(event.league, event.id);
  const label = event.shortName || event.name;

  return (
    <button
      type="button"
      onClick={() =>
        toggleWatch({
          league: event.league,
          eventId: event.id,
          startsAt: event.status.startsAt,
          shortName: label,
          state: event.status.state,
        })
      }
      aria-pressed={watching}
      aria-label={watching ? `Stop watching ${label}` : `Watch ${label}`}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:bg-[var(--color-surface-2)] ${
        watching ? "text-[var(--color-warn)]" : "text-[var(--color-muted)]"
      }`}
    >
      <StarIcon className="h-5 w-5" filled={watching} />
    </button>
  );
}
