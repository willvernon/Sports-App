"use client";

import Image from "next/image";
import { useState } from "react";
import type { Team } from "@/lib/types";
import { cn } from "@/lib/utils";
import { teamCssColor, teamCssColorAlpha } from "@/lib/utils/teamColors";

/**
 * Team crest with a real fallback.
 *
 * Logos are hotlinked from ESPN's CDN, which fails more often than you'd think
 * — offline, ad blockers, corporate proxies, or the CDN itself. A broken-image
 * glyph in every card is a worse failure than no logo at all, so a failed load
 * degrades to the team's initials on its own colour, which still identifies the
 * team and keeps the row height stable.
 */
export function TeamLogo({
  team,
  size = 28,
  className,
}: {
  team?: Team;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!team?.logo_url || failed) {
    const initials = (team?.abbreviation ?? "—").slice(0, 3).toUpperCase();

    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full font-bold tabular-nums",
          className
        )}
        style={{
          width: size,
          height: size,
          background: teamCssColorAlpha(0.16, team?.color, team?.alternate_color),
          color: teamCssColor(team?.color, team?.alternate_color, "rgba(255,255,255,0.55)"),
          fontSize: Math.max(9, size * 0.34),
          letterSpacing: "-0.02em",
        }}
      >
        {initials}
      </span>
    );
  }

  return (
    <Image
      src={team.logo_url}
      alt=""
      width={size}
      height={size}
      unoptimized
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
