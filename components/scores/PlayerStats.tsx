"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  TeamPlayerStats,
  PlayerStatCategory,
  GameStatus,
  Game,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Check if a hex color is too dark on a dark background */
function isTooDark(hex: string): boolean {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.12;
}

function lightenColor(hex: string): string {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const min = 100;
  return [Math.max(r, min), Math.max(g, min), Math.max(b, min)]
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("");
}

function resolveColor(hex?: string): string | undefined {
  if (!hex) return undefined;
  return isTooDark(hex) ? lightenColor(hex) : hex;
}

/** Determine which categories should start expanded */
function getDefaultExpanded(categories: PlayerStatCategory[]): Set<string> {
  // Football: expand first 3 (Passing, Rushing, Receiving)
  // Basketball: expand all (usually just Starters + Bench)
  const names = categories.map((c) => c.name);
  const isBasketball = names.some((n) => n === "starters" || n === "bench");
  if (isBasketball) return new Set(names);
  return new Set(names.slice(0, 3));
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function PlayerStatsSkeleton() {
  return (
    <div className="space-y-4">
      {/* Team toggle skeleton */}
      <div className="flex gap-2">
        <div className="h-[44px] flex-1 rounded-full bg-muted/40" />
        <div className="h-[44px] flex-1 rounded-full bg-muted/40" />
      </div>
      {/* Category skeletons */}
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-10 rounded-lg bg-muted/30" />
          <div className="space-y-1">
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-muted/40" />
                <div className="h-5 w-24 rounded bg-muted/30" />
                <div className="ml-auto flex gap-3">
                  <div className="h-5 w-10 rounded bg-muted/20" />
                  <div className="h-5 w-10 rounded bg-muted/20" />
                  <div className="h-5 w-10 rounded bg-muted/20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function TeamToggle({
  teams,
  activeIndex,
  onSelect,
  game,
}: {
  teams: TeamPlayerStats[];
  activeIndex: number;
  onSelect: (index: number) => void;
  game: Game;
}) {
  return (
    <div className="flex gap-2">
      {teams.map((team, idx) => {
        const isActive = idx === activeIndex;
        const color = resolveColor(
          team.homeAway === "away"
            ? game.away_team?.color
            : game.home_team?.color
        );
        const altColor = resolveColor(
          team.homeAway === "away"
            ? game.away_team?.alternate_color
            : game.home_team?.alternate_color
        );
        const displayColor = color ?? altColor;

        return (
          <button
            key={team.teamId}
            type="button"
            onClick={() => onSelect(idx)}
            className={cn(
              `flex min-h-[44px] flex-1 items-center justify-center gap-2
              rounded-full px-4 py-2 text-sm font-medium transition-all`,
              isActive
                ? "text-white"
                : `border border-white/10 bg-white/5 text-muted-foreground
                  hover:text-foreground`
            )}
            style={
              isActive && displayColor
                ? { backgroundColor: `#${displayColor}` }
                : isActive
                  ? { backgroundColor: "hsl(var(--accent))" }
                  : undefined
            }
          >
            {team.teamLogo && (
              <Image
                src={team.teamLogo}
                alt={team.teamAbbreviation}
                width={20}
                height={20}
                className="object-contain"
                unoptimized
              />
            )}
            <span>{team.teamAbbreviation}</span>
          </button>
        );
      })}
    </div>
  );
}

function CategorySection({
  category,
  isExpanded,
  onToggle,
}: {
  category: PlayerStatCategory;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const router = useRouter();
  // Pick which label columns to show. For mobile, we limit the visible columns
  // and make the rest scrollable.
  const labels = category.labels;

  return (
    <div
      className="overflow-hidden rounded-xl border border-border/40 bg-card/30"
    >
      {/* Category Header */}
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-[44px] w-full items-center justify-between px-4
          py-2.5 text-left transition-colors hover:bg-accent/10"
      >
        <span className="text-sm font-semibold text-foreground">
          {category.displayName}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform duration-200",
            isExpanded && "rotate-180"
          )}
        />
      </button>

      {/* Collapsible content */}
      <div
        className={cn(
          "grid transition-all duration-200",
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          {/* Horizontally scrollable stat table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse">
              {/* Column headers */}
              <thead>
                <tr className="border-t border-border/20">
                  <th
                    className="sticky left-0 z-10 bg-card/90 py-2 pl-4 pr-2
                      text-left text-xs font-medium text-muted-foreground
                      backdrop-blur-sm"
                  >
                    Player
                  </th>
                  {labels.map((label, i) => (
                    <th
                      key={i}
                      className="whitespace-nowrap px-2 py-2 text-right text-xs
                        font-medium text-muted-foreground"
                      title={category.descriptions?.[i]}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {category.athletes.map((line, rowIdx) => (
                  <tr
                    key={line.athlete.id || rowIdx}
                    className="border-t border-border/10 transition-colors hover:bg-accent/5"
                    role={line.athlete.id ? "link" : undefined}
                    tabIndex={line.athlete.id ? 0 : undefined}
                    onClick={() => {
                      if (line.athlete.id) {
                        router.push(`/players/${line.athlete.id}`);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (
                        line.athlete.id &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        router.push(`/players/${line.athlete.id}`);
                      }
                    }}
                  >
                    {/* Player cell - sticky on mobile */}
                    <td
                      className="sticky left-0 z-10 bg-card/90 py-1.5 pl-4 pr-2
                        backdrop-blur-sm"
                    >
                      <div className="flex items-center gap-2">
                        {/* Headshot */}
                        <div
                          className="relative h-7 w-7 shrink-0 overflow-hidden
                            rounded-full bg-muted/40"
                        >
                          {line.athlete.headshot ? (
                            <Image
                              src={line.athlete.headshot}
                              alt={line.athlete.shortName}
                              fill
                              className="object-cover"
                              sizes="28px"
                              unoptimized
                            />
                          ) : (
                            <span
                              className="flex h-full w-full items-center
                                justify-center text-[10px] font-medium
                                text-muted-foreground"
                            >
                              {line.athlete.shortName
                                .split(" ")
                                .map((w) => w[0])
                                .join("")
                                .slice(0, 2)}
                            </span>
                          )}
                        </div>

                        {/* Name + position */}
                        <div className="min-w-0">
                          <div
                            className={cn(
                              "truncate text-sm font-medium text-foreground",
                              line.athlete.id && "underline-offset-2 group-hover:underline"
                            )}
                          >
                            {line.athlete.shortName}
                          </div>
                          <div
                            className="flex items-center gap-1 text-[10px]
                              text-muted-foreground"
                          >
                            {line.athlete.position && (
                              <span>{line.athlete.position}</span>
                            )}
                            {line.athlete.jersey && (
                              <span>#{line.athlete.jersey}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Stat values */}
                    {line.stats.map((val, colIdx) => (
                      <td
                        key={colIdx}
                        className="whitespace-nowrap px-2 py-1.5 text-right
                          font-mono text-sm tabular-nums text-foreground/80"
                      >
                        {val === "0" ? (
                          <span className="text-muted-foreground/50">0</span>
                        ) : (
                          val || "--"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}

                {/* Totals row */}
                {category.totals && category.totals.length > 0 && (
                  <tr className="border-t border-border/30 bg-muted/10">
                    <td
                      className="sticky left-0 z-10 bg-muted/10 py-2 pl-4 pr-2
                        text-sm font-bold text-foreground backdrop-blur-sm"
                    >
                      TEAM
                    </td>
                    {category.totals.map((val, colIdx) => (
                      <td
                        key={colIdx}
                        className="whitespace-nowrap px-2 py-2 text-right
                          font-mono text-sm font-bold tabular-nums
                          text-foreground"
                      >
                        {val || "--"}
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

interface PlayerStatsProps {
  playerStats?: TeamPlayerStats[];
  game: Game;
  isLoading?: boolean;
  gameStatus?: GameStatus;
  errorMessage?: string;
}

export function PlayerStats({
  playerStats,
  game,
  isLoading,
  gameStatus,
  errorMessage,
}: PlayerStatsProps) {
  const [activeTeamIndex, setActiveTeamIndex] = useState(0);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );
  const initializedRef = useRef(false);

  const activeTeam = playerStats?.[activeTeamIndex];

  // Initialize expanded categories when data first loads
  useEffect(() => {
    if (activeTeam && !initializedRef.current) {
      setExpandedCategories(getDefaultExpanded(activeTeam.categories));
      initializedRef.current = true;
    }
  }, [activeTeam]);

  if (isLoading) {
    return <PlayerStatsSkeleton />;
  }

  if (errorMessage) {
    return (
      <div
        className="rounded-2xl border border-border/40 bg-card/30 p-6
          text-center text-sm text-muted-foreground"
      >
        {errorMessage}
      </div>
    );
  }

  const hasStats = playerStats && playerStats.length > 0;
  if (!hasStats) {
    let message = "Player stats are not available for this game.";
    if (gameStatus === "scheduled") {
      message = "Player stats will appear once the game begins.";
    } else if (gameStatus === "live") {
      message = "Player stats are not available yet.";
    }

    return (
      <div
        className="rounded-2xl border border-border/40 bg-card/30 p-6
          text-center text-sm text-muted-foreground"
      >
        {message}
      </div>
    );
  }

  const toggleCategory = (name: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const handleTeamSelect = (index: number) => {
    setActiveTeamIndex(index);
    // Reset expanded categories for the new team
    const newTeam = playerStats[index];
    if (newTeam) {
      setExpandedCategories(getDefaultExpanded(newTeam.categories));
    }
  };

  return (
    <div className="space-y-3">
      {/* Team Toggle */}
      <TeamToggle
        teams={playerStats}
        activeIndex={activeTeamIndex}
        onSelect={handleTeamSelect}
        game={game}
      />

      {/* Stat Categories */}
      {activeTeam && (
        <div className="space-y-2">
          {activeTeam.categories.map((category) => (
            <CategorySection
              key={category.name}
              category={category}
              isExpanded={expandedCategories.has(category.name)}
              onToggle={() => toggleCategory(category.name)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
