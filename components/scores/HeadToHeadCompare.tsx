"use client";

import { cn } from "@/lib/utils";
import type { GameCompareStatRow, GameStatus } from "@/lib/types";

function formatCenterLabel(label: string) {
  return label;
}

/**
 * Returns true if a hex color (without #) is too dark to be visible on a dark background.
 * Uses relative luminance -- anything below ~0.08 is essentially invisible.
 */
function isTooDark(hex: string): boolean {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
  // Perceived brightness (ITU-R BT.709)
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.12;
}

/** Lighten a dark hex color by bumping each RGB channel to a minimum visible threshold. */
function lightenColor(hex: string): string {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const minChannel = 100;
  const lr = Math.max(r, minChannel);
  const lg = Math.max(g, minChannel);
  const lb = Math.max(b, minChannel);
  return [lr, lg, lb].map((c) => c.toString(16).padStart(2, "0")).join("");
}

/** Pick a visible color: swap to alternate if primary is too dark, lighten as last resort. */
function resolveTeamColor(
  primary?: string,
  alternate?: string
): string | undefined {
  if (!primary) return undefined;
  if (isTooDark(primary)) {
    if (alternate && !isTooDark(alternate)) return alternate;
    return lightenColor(primary);
  }
  return primary;
}

function computeSidePct(row: GameCompareStatRow): { leftPct: number; rightPct: number } {
  const lv = row.leftValue;
  const rv = row.rightValue;

  if (typeof lv !== "number" || typeof rv !== "number") {
    return { leftPct: 50, rightPct: 50 };
  }

  const total = Math.abs(lv) + Math.abs(rv);
  if (!Number.isFinite(total) || total <= 0) return { leftPct: 50, rightPct: 50 };

  const leftShare = (Math.abs(lv) / total) * 100;
  return {
    leftPct: leftShare,
    rightPct: 100 - leftShare,
  };
}

export function HeadToHeadCompare({
  rows,
  leftTeamAbbr,
  rightTeamAbbr,
  leftTeamColor: rawLeftColor,
  rightTeamColor: rawRightColor,
  leftTeamAltColor,
  rightTeamAltColor,
  isLoading,
  gameStatus,
  statsAvailable,
  errorMessage,
}: {
  rows: GameCompareStatRow[];
  leftTeamAbbr: string;
  rightTeamAbbr: string;
  leftTeamColor?: string;
  rightTeamColor?: string;
  leftTeamAltColor?: string;
  rightTeamAltColor?: string;
  isLoading?: boolean;
  gameStatus?: GameStatus;
  statsAvailable?: boolean;
  errorMessage?: string;
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="h-5 w-14 rounded bg-muted/40" />
              <div className="h-5 w-40 rounded bg-muted/40" />
              <div className="h-5 w-14 rounded bg-muted/40" />
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-muted/30">
              <div className="absolute left-1/2 top-0 h-2 w-[2px] bg-white/15" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-border/40 bg-card/30 p-6 text-center text-sm text-muted-foreground">
        {errorMessage}
      </div>
    );
  }

  const statsMissing = !rows || rows.length === 0 || statsAvailable === false;
  if (statsMissing) {
    let message = "Stats unavailable for this game yet.";
    if (gameStatus === "scheduled") {
      message = "Stats start once the game begins.";
    } else if (gameStatus === "live") {
      message = "Live stats are not available yet.";
    } else if (gameStatus === "final") {
      message = "Final stats unavailable for this game.";
    }

    return (
      <div className="rounded-2xl border border-border/40 bg-card/30 p-6 text-center text-sm text-muted-foreground">
        {message}
      </div>
    );
  }

  // Resolve colors: swap to alternate if primary is too dark for dark UI
  const leftTeamColor = resolveTeamColor(rawLeftColor, leftTeamAltColor);
  const rightTeamColor = resolveTeamColor(rawRightColor, rightTeamAltColor);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{leftTeamAbbr}</span>
        <span>Head-to-head</span>
        <span>{rightTeamAbbr}</span>
      </div>

      {rows.map((row) => {
        const { leftPct, rightPct } = computeSidePct(row);

        const lv = typeof row.leftValue === "number" ? row.leftValue : null;
        const rv = typeof row.rightValue === "number" ? row.rightValue : null;
        const leftWins = lv !== null && rv !== null && lv > rv;
        const rightWins = lv !== null && rv !== null && rv > lv;

        // Winner bar is full color, loser bar is dimmed
        const leftBarColor = leftTeamColor
          ? `#${leftTeamColor}${leftWins ? "" : "55"}`
          : undefined;
        const rightBarColor = rightTeamColor
          ? `#${rightTeamColor}${rightWins ? "" : "55"}`
          : undefined;

        return (
          <div key={row.key} className="space-y-2">
            <div className="flex items-center justify-between text-base font-semibold">
              <div
                className={cn(
                  "w-16 text-left",
                  leftWins ? "font-bold text-white" : "text-muted-foreground"
                )}
              >
                {row.leftDisplay}
              </div>
              <div className="flex-1 px-3 text-center text-muted-foreground text-sm">
                {formatCenterLabel(row.label)}
              </div>
              <div
                className={cn(
                  "w-16 text-right",
                  rightWins ? "font-bold text-white" : "text-muted-foreground"
                )}
              >
                {row.rightDisplay}
              </div>
            </div>

            <div className="flex h-2 w-full items-center gap-0.5 rounded-full bg-muted/20">
              {/* Left bar */}
              <div
                className={cn(
                  "h-2 rounded-l-full transition-all duration-300",
                  !leftTeamColor && (leftWins ? "bg-blue-500" : "bg-blue-500/30")
                )}
                style={{
                  width: `${leftPct}%`,
                  ...(leftBarColor ? { backgroundColor: leftBarColor } : {}),
                }}
              />

              {/* Right bar */}
              <div
                className={cn(
                  "h-2 rounded-r-full transition-all duration-300",
                  !rightTeamColor && (rightWins ? "bg-emerald-500" : "bg-emerald-500/30")
                )}
                style={{
                  width: `${rightPct}%`,
                  ...(rightBarColor ? { backgroundColor: rightBarColor } : {}),
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}


