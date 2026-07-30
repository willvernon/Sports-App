"use client";

import Image from "next/image";
import { useState } from "react";
import type { Team } from "@/lib/types";
import { cn } from "@/lib/utils";
import { teamCssColor, teamCssColorAlpha } from "@/lib/utils/teamColors";

/**
 * Team crest — no plate. Slightly larger default so marks stay readable on
 * the dark card without a uniform disc behind them.
 */
export function TeamLogo({
  team,
  size = 32,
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
          background: teamCssColorAlpha(
            0.16,
            team?.color,
            team?.alternate_color
          ),
          color: teamCssColor(
            team?.color,
            team?.alternate_color,
            "rgba(255,255,255,0.55)"
          ),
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
