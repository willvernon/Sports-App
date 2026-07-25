"use client";

import type { FavoriteTeam } from "@/lib/types";
import { StarIcon } from "./icons";
import { usePreferences } from "./PreferencesProvider";

/** Follow/unfollow control. Followed teams get pinned to the top of the feed. */
export function FavoriteTeamButton({ team }: { team: FavoriteTeam }) {
  const { toggleTeam, isFavoriteTeam } = usePreferences();
  const following = isFavoriteTeam(team.league, team.teamId);

  return (
    <button
      type="button"
      onClick={() => toggleTeam(team)}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${team.displayName}` : `Follow ${team.displayName}`}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
        following
          ? "bg-[var(--color-warn)]/15 text-[var(--color-warn)]"
          : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
      }`}
    >
      <StarIcon className="h-4 w-4" filled={following} />
      {following ? "Following" : "Follow"}
    </button>
  );
}
