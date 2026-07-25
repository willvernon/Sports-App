"use client";

import { useState } from "react";
import type { TeamRef } from "@/lib/types";

/**
 * Team crest with a graceful fallback.
 *
 * Uses a plain <img> rather than next/image on purpose: logos come from ESPN's
 * CDN, and when that's unreachable (offline, blocked network, fixture mode) the
 * optimizer would fail the whole request. Here a failed load just swaps in the
 * team's initials on its own colour, which reads fine and never breaks layout.
 */
export function TeamLogo({
  team,
  size = 32,
  className = "",
}: {
  team: TeamRef;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showFallback = !team.logo || failed;

  if (showFallback) {
    const initials = team.abbreviation.slice(0, 3).toUpperCase();
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold tabular ${className}`}
        style={{
          width: size,
          height: size,
          background: team.color ? `${team.color}26` : "var(--color-surface-3)",
          color: team.color ?? "var(--color-muted)",
          border: `1px solid ${team.color ? `${team.color}59` : "var(--color-line)"}`,
          fontSize: Math.max(9, size * 0.32),
          letterSpacing: "-0.02em",
        }}
        aria-hidden="true"
      >
        {initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={team.logo}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
