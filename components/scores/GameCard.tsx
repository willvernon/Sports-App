"use client";

import Image from "next/image";
import { Star } from "lucide-react";
import type { Game, League } from "@/lib/types";
import { formatOdds, formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { PossessionIndicator } from "@/components/scores/PossessionIndicator";
import {
  SpecialGameBadge,
  getSpecialTypeLabel,
} from "@/components/scores/SpecialGameBadge";

interface GameCardProps {
  game: Game;
  isWatching?: boolean;
  onToggleWatch?: () => void;
  onClick?: () => void;
  showLeagueBadge?: boolean;
}

function statusRight(game: Game): { text: string; live?: boolean } {
  if (game.status === "live") {
    return {
      text: [game.period, game.clock].filter(Boolean).join(" "),
      live: true,
    };
  }
  if (game.status === "final") {
    return { text: "Final" };
  }
  return { text: formatTime(game.scheduled_date) };
}

export function GameCard({
  game,
  isWatching = false,
  onToggleWatch,
  onClick,
  showLeagueBadge = true,
}: GameCardProps) {
  const status = statusRight(game);
  const showScores = game.status === "live" || game.status === "final";
  const awayAbbr = game.away_team?.abbreviation || "TBD";
  const homeAbbr = game.home_team?.abbreviation || "TBD";
  const special = game.special_type;
  const specialLabel = special
    ? getSpecialTypeLabel(special, game.league)
    : null;
  const openLabel = `${awayAbbr} at ${homeAbbr}${specialLabel ? `, ${specialLabel}` : ""}`;

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl bg-white/[0.05] px-4 py-3.5 text-left",
        "transition-colors",
        onClick && "active:bg-white/[0.08]",
        special === "championship" || special === "super_bowl"
          ? "ring-1 ring-amber-400/25"
          : special === "all_star"
            ? "ring-1 ring-sky-400/20"
            : special
              ? "ring-1 ring-red-400/20"
              : null
      )}
    >
      {onClick && (
        <button
          type="button"
          className="absolute inset-0 z-0 rounded-2xl"
          aria-label={openLabel}
          onClick={onClick}
        />
      )}

      <div className="pointer-events-none relative z-10">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {showLeagueBadge && (
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {game.league}
              </span>
            )}
            {special && (
              <SpecialGameBadge type={special} league={game.league} />
            )}
            {game.broadcast && (
              <span className="text-[11px] text-muted-foreground/70">
                · {game.broadcast}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                status.live ? "text-red-400" : "text-muted-foreground"
              )}
            >
              {status.live && (
                <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              )}
              {status.text}
            </span>
            {onToggleWatch && <span className="inline-block h-11 w-11" />}
          </div>
        </div>

        <TeamRow
          logo={game.away_team?.logo_url}
          abbr={awayAbbr}
          name={game.away_team?.name}
          score={game.away_score}
          showScore={showScores}
          league={game.league}
          possession={game.possession === "away" && game.status === "live"}
          odds={
            typeof game.odds_away_ml === "number"
              ? formatOdds(game.odds_away_ml)
              : undefined
          }
        />
        <div className="h-2.5" />
        <TeamRow
          logo={game.home_team?.logo_url}
          abbr={homeAbbr}
          name={game.home_team?.name}
          score={game.home_score}
          showScore={showScores}
          league={game.league}
          possession={game.possession === "home" && game.status === "live"}
          odds={
            typeof game.odds_home_ml === "number"
              ? formatOdds(game.odds_home_ml)
              : undefined
          }
        />

        {(typeof game.odds_spread === "number" ||
          typeof game.odds_total === "number") &&
          game.status === "scheduled" && (
            <div className="mt-3 flex gap-2 border-t border-white/5 pt-2.5 text-[11px] text-muted-foreground">
              {typeof game.odds_spread === "number" && (
                <span>
                  Spread {game.odds_spread > 0 ? "+" : ""}
                  {game.odds_spread}
                </span>
              )}
              {typeof game.odds_total === "number" && (
                <span>O/U {game.odds_total}</span>
              )}
            </div>
          )}
      </div>

      {onToggleWatch && (
        <button
          type="button"
          aria-label={isWatching ? "Unwatch" : "Watch"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatch();
          }}
          className="absolute right-3 top-2.5 z-20 flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          <Star
            className={cn(
              "h-4 w-4",
              isWatching
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            )}
          />
        </button>
      )}
    </div>
  );
}

function TeamRow({
  logo,
  abbr,
  name,
  score,
  showScore,
  league,
  possession,
  odds,
}: {
  logo?: string;
  abbr: string;
  name?: string;
  score?: number;
  showScore: boolean;
  league: League;
  possession?: boolean;
  odds?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 object-contain"
          unoptimized
        />
      ) : (
        <div className="h-7 w-7 rounded-full bg-white/10" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[15px] font-semibold tracking-tight">{abbr}</span>
          {possession && <PossessionIndicator league={league} size={12} />}
        </div>
        {name && (
          <div className="truncate text-xs text-muted-foreground">{name}</div>
        )}
      </div>
      {!showScore && odds && (
        <span className="text-xs tabular-nums text-muted-foreground">{odds}</span>
      )}
      {showScore && (
        <span className="min-w-[2ch] text-right text-xl font-bold tabular-nums tracking-tight">
          {score ?? 0}
        </span>
      )}
    </div>
  );
}
