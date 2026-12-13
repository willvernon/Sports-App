"use client";

import { memo, type ReactNode } from "react";
import Link from "next/link";
import { Star, Tv } from "lucide-react";
import type { Game, GameWeather, Team } from "@/lib/types";
import { formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  favoredSide,
  resolveConsensus,
  spreadForSide,
} from "@/lib/betting/consensus";
import { PossessionIndicator } from "@/components/scores/PossessionIndicator";
import {
  SpecialGameBadge,
  getSpecialTypeLabel,
} from "@/components/scores/SpecialGameBadge";
import { TeamLogo } from "@/components/scores/TeamLogo";
import { WeatherChip } from "@/components/scores/WeatherChip";
import { WinProbabilityBar } from "@/components/scores/WinProbabilityBar";

interface GameCardProps {
  game: Game;
  isWatching?: boolean;
  onToggleWatch?: (gameId: string) => void;
  href?: string;
  /** Seed caches / analytics before navigation; receives the card's game. */
  onNavigate?: (game: Game) => void;
  showLeagueBadge?: boolean;
  timezone?: string;
}

function statusCenter(
  game: Game,
  timezone?: string
): { text: string; live?: boolean } {
  if (game.status === "live") {
    return {
      text: [game.period, game.clock].filter(Boolean).join(" ") || "Live",
      live: true,
    };
  }
  if (game.status === "final") return { text: "Final" };
  if (game.status === "postponed") return { text: "Postponed" };
  if (game.status === "cancelled") return { text: "Cancelled" };
  return { text: formatTime(game.scheduled_date, timezone) };
}

function trimRecord(record?: string): string | undefined {
  const trimmed = record?.trim();
  return trimmed || undefined;
}

/**
 * Stacked scoreboard — away on top, home below, the number that matters
 * (spread or score) on the right so the row fills the card instead of
 * leaving a hole in the middle.
 */
export const GameCard = memo(function GameCard({
  game,
  isWatching = false,
  onToggleWatch,
  href,
  onNavigate,
  showLeagueBadge = true,
  timezone,
}: GameCardProps) {
  const status = statusCenter(game, timezone);
  const showScores = game.status === "live" || game.status === "final";
  const isFinal = game.status === "final";

  const away = game.away_team;
  const home = game.home_team;
  const awayAbbr = away?.abbreviation || "TBD";
  const homeAbbr = home?.abbreviation || "TBD";
  const awayName = away?.display_name || away?.name || awayAbbr;
  const homeName = home?.display_name || home?.name || homeAbbr;

  const special = game.special_type;
  const specialLabel = special
    ? getSpecialTypeLabel(special, game.league)
    : null;
  const openLabel = `${awayAbbr} at ${homeAbbr}${specialLabel ? `, ${specialLabel}` : ""}`;

  const favored = game.status === "scheduled" ? favoredSide(game) : null;
  const consensus = game.status === "scheduled" ? resolveConsensus(game) : null;

  const awayWon = isFinal && (game.away_score ?? 0) > (game.home_score ?? 0);
  const homeWon = isFinal && (game.home_score ?? 0) > (game.away_score ?? 0);
  // Only dim a loser when there is a clear winner (ties keep both full opacity).
  const dimAway = isFinal && homeWon;
  const dimHome = isFinal && awayWon;

  const awayLine =
    game.status === "scheduled" ? spreadForSide(game, "away") : null;
  const homeLine =
    game.status === "scheduled" ? spreadForSide(game, "home") : null;

  const facts = buildFacts(game);
  const interactive = Boolean(href || onNavigate);

  return (
    <article
      data-testid="game-card"
      className={cn(
        "group relative flex w-full flex-col rounded-2xl bg-white/[0.05]",
        "transition-colors md:hover:bg-white/[0.07]",
        interactive && "active:bg-white/[0.08]",
        special === "championship" || special === "super_bowl"
          ? "ring-1 ring-amber-400/25"
          : special === "all_star"
            ? "ring-1 ring-sky-400/20"
            : special
              ? "ring-1 ring-red-400/20"
              : null
      )}
    >
      {href ? (
        <Link
          href={href}
          className="absolute inset-0 z-0 rounded-2xl"
          aria-label={openLabel}
          // Large grids (CFB Saturdays) thrash the network if every card
          // prefetches; hover/focus still prefetch via Next defaults on intent.
          prefetch={false}
          onClick={() => onNavigate?.(game)}
        />
      ) : onNavigate ? (
        <button
          type="button"
          className="absolute inset-0 z-0 rounded-2xl"
          aria-label={openLabel}
          onClick={() => onNavigate(game)}
        />
      ) : null}

      <div
        className="pointer-events-none relative z-10 flex min-w-0 flex-1
          flex-col px-3.5 pb-3 pt-2.5"
      >
        <div
          className={cn(
            "mb-2.5 flex items-center gap-1.5",
            onToggleWatch && "pr-10"
          )}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5">
            {showLeagueBadge && (
              <span
                className="text-[11px] font-semibold uppercase tracking-wide
                  text-muted-foreground"
              >
                {game.league}
              </span>
            )}
            {special && (
              <SpecialGameBadge type={special} league={game.league} />
            )}
            <span
              className={cn(
                "shrink-0 text-sm font-semibold tabular-nums",
                status.live ? "text-red-400" : "text-muted-foreground"
              )}
            >
              {status.live && (
                <span
                  className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse
                    rounded-full bg-red-500"
                />
              )}
              {status.text}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <TeamRow
            label="Away"
            team={away}
            name={awayName}
            title={away?.name ?? awayName}
            abbr={awayAbbr}
            record={trimRecord(game.away_record)}
            number={showScores ? String(game.away_score ?? 0) : awayLine}
            numberKind={showScores ? "score" : "line"}
            isFavored={favored === "away"}
            dimmed={dimAway}
            hasPossession={game.possession === "away" && game.status === "live"}
            league={game.league}
          />
          <TeamRow
            label="Home"
            isHome
            team={home}
            name={homeName}
            title={home?.name ?? homeName}
            abbr={homeAbbr}
            record={trimRecord(game.home_record)}
            number={showScores ? String(game.home_score ?? 0) : homeLine}
            numberKind={showScores ? "score" : "line"}
            isFavored={favored === "home"}
            dimmed={dimHome}
            hasPossession={game.possession === "home" && game.status === "live"}
            league={game.league}
          />
        </div>

        {consensus && (
          <WinProbabilityBar
            consensus={consensus}
            homeTeam={home}
            awayTeam={away}
            className="mt-2.5"
          />
        )}

        {facts.length > 0 && (
          <div
            className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-0.5
              border-t border-white/5 pt-2 text-[11px] leading-tight
              text-muted-foreground [&>*]:inline-flex [&>*]:max-w-full
              [&>*]:items-center"
          >
            {facts}
          </div>
        )}
      </div>

      {onToggleWatch && (
        <button
          type="button"
          aria-label={
            isWatching ? `Unwatch ${openLabel}` : `Watch ${openLabel}`
          }
          aria-pressed={isWatching}
          onClick={(event) => {
            event.stopPropagation();
            onToggleWatch(game.id);
          }}
          className="absolute right-1 top-0.5 z-20 flex h-11 w-11 items-center
            justify-center rounded-full transition-colors hover:bg-white/10"
        >
          <Star
            className={cn(
              "h-3.5 w-3.5",
              isWatching
                ? "fill-yellow-400 text-yellow-400"
                : `text-muted-foreground md:text-muted-foreground/40
                  md:group-hover:text-muted-foreground`
            )}
          />
        </button>
      )}
    </article>
  );
});

function TeamRow({
  label,
  isHome = false,
  team,
  name,
  title,
  abbr,
  record,
  number,
  numberKind,
  isFavored,
  dimmed,
  hasPossession,
  league,
}: {
  label: string;
  isHome?: boolean;
  team?: Team;
  name: string;
  title: string;
  abbr: string;
  record?: string;
  number?: string | null;
  numberKind: "line" | "score";
  isFavored?: boolean;
  dimmed?: boolean;
  hasPossession?: boolean;
  league: Game["league"];
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5",
        dimmed && "opacity-55"
      )}
    >
      <div className="flex shrink-0 items-center gap-1.5">
        <TeamLogo team={team} size={36} />
        {hasPossession && <PossessionIndicator league={league} size={12} />}
      </div>
      <div className="min-w-0 flex-1">
        <span className="sr-only">{label}:</span>
        <div
          className="flex min-w-0 items-baseline gap-1 truncate text-sm
            font-semibold leading-snug tracking-tight"
          title={title}
        >
          {isHome && (
            <span aria-hidden className="font-semibold text-muted-foreground">
              @
            </span>
          )}
          <span className="truncate">{name}</span>
        </div>
        <div className="truncate text-xs tabular-nums text-muted-foreground">
          <span className="font-semibold uppercase tracking-wide">{abbr}</span>
          {record && (
            <span className="text-muted-foreground/80"> {record}</span>
          )}
        </div>
      </div>
      <div
        className={cn(
          "shrink-0 tabular-nums",
          numberKind === "score"
            ? "text-2xl font-bold leading-none tracking-tight"
            : "min-w-[2.75rem] text-right text-sm font-semibold leading-none",
          numberKind === "line" &&
            (isFavored ? "text-foreground" : "text-muted-foreground")
        )}
      >
        {number || (
          <span className="invisible font-semibold" aria-hidden>
            PK
          </span>
        )}
      </div>
    </div>
  );
}

function weatherMatters(weather?: GameWeather): boolean {
  if (!weather) return false;
  if (weather.is_indoor) return true;
  return typeof weather.wind_mph === "number" && weather.wind_mph >= 15;
}

function buildFacts(game: Game) {
  const facts: ReactNode[] = [];

  if (typeof game.odds_total === "number" && game.status === "scheduled") {
    facts.push(
      <span key="total" className="font-medium tabular-nums text-foreground/70">
        O/U {game.odds_total}
      </span>
    );
  }

  const broadcast = game.broadcast || game.streaming?.[0];
  if (broadcast) {
    facts.push(
      <span key="tv" title={broadcast}>
        <Tv className="mr-0.5 h-3 w-3 shrink-0" />
        <span className="max-w-[9rem] truncate">{broadcast}</span>
      </span>
    );
  }

  if (weatherMatters(game.weather)) {
    facts.push(<WeatherChip key="weather" weather={game.weather!} />);
  }

  return facts.slice(0, 2);
}
