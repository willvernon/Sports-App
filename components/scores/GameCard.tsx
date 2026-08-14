"use client";

import { memo, type ReactNode } from "react";
import Link from "next/link";
import { MapPin, Star, Tv } from "lucide-react";
import type { Game } from "@/lib/types";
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

/**
 * Center-oriented card — away left / home right, shared horizontal rows.
 *
 * A 3-column grid with matching rows keeps logos, names, and lines locked
 * to the same baseline on both sides so the card doesn't feel lopsided or
 * sparse.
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

  const favored =
    game.status === "scheduled" ? favoredSide(game) : null;
  const consensus =
    game.status === "scheduled" ? resolveConsensus(game) : null;

  const awayWon =
    isFinal && (game.away_score ?? 0) > (game.home_score ?? 0);
  const homeWon =
    isFinal && (game.home_score ?? 0) > (game.away_score ?? 0);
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

      <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col px-3.5 pb-3 pt-2.5">
        {/* Header: league · kickoff · star gutter */}
        <div
          className={cn(
            "mb-2 flex items-center gap-1.5",
            onToggleWatch && "pr-10"
          )}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5">
            {showLeagueBadge && (
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {game.league}
              </span>
            )}
            {special && (
              <SpecialGameBadge type={special} league={game.league} />
            )}
          </div>
          <span
            className={cn(
              "shrink-0 text-sm font-semibold tabular-nums",
              status.live ? "text-red-400" : "text-muted-foreground"
            )}
          >
            {status.live && (
              <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            )}
            {status.text}
          </span>
        </div>

        {/*
          Matchup grid — rows stay synchronized:
            1 logos + @
            2 short names
            3 record · line  OR  score
        */}
        <div className="grid grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1">
          {/* Row 1 — logos */}
          <div className="flex items-center justify-start gap-1.5">
            <TeamLogo team={away} size={36} />
            {game.possession === "away" && game.status === "live" && (
              <PossessionIndicator league={game.league} size={12} />
            )}
          </div>
          <div className="flex items-center justify-center self-center">
            <span
              aria-hidden
              className="text-sm font-semibold leading-none text-muted-foreground/80"
            >
              @
            </span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            {game.possession === "home" && game.status === "live" && (
              <PossessionIndicator league={game.league} size={12} />
            )}
            <TeamLogo team={home} size={36} />
          </div>

          {/* Row 2 — names (short display name only — no abbr stack) */}
          <div className="min-w-0 text-left">
            <span className="sr-only">Away:</span>
            <div
              className={cn(
                "truncate text-sm font-semibold leading-snug tracking-tight",
                dimAway && "opacity-55"
              )}
              title={away?.name ?? awayName}
            >
              {awayName}
            </div>
          </div>
          <div />
          <div className="min-w-0 text-right">
            <span className="sr-only">Home:</span>
            <div
              className={cn(
                "truncate text-sm font-semibold leading-snug tracking-tight",
                dimHome && "opacity-55"
              )}
              title={home?.name ?? homeName}
            >
              {homeName}
            </div>
          </div>

          {/* Row 3 — record + spread, or big scores */}
          {showScores ? (
            <>
              <div
                className={cn(
                  "text-left text-2xl font-bold tabular-nums leading-none tracking-tight",
                  dimAway && "opacity-55"
                )}
              >
                {game.away_score ?? 0}
              </div>
              <div />
              <div
                className={cn(
                  "text-right text-2xl font-bold tabular-nums leading-none tracking-tight",
                  dimHome && "opacity-55"
                )}
              >
                {game.home_score ?? 0}
              </div>
            </>
          ) : (
            <>
              <SideMeta
                align="left"
                abbr={awayAbbr}
                record={game.away_record}
                line={awayLine}
                isFavored={favored === "away"}
              />
              <div />
              <SideMeta
                align="right"
                abbr={homeAbbr}
                record={game.home_record}
                line={homeLine}
                isFavored={favored === "home"}
              />
            </>
          )}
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
          <div className="mt-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 border-t border-white/5 pt-2 text-[11px] leading-tight text-muted-foreground [&>*]:inline-flex [&>*]:max-w-full [&>*]:items-center">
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
          className="absolute right-1 top-0.5 z-20 flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
        >
          <Star
            className={cn(
              "h-3.5 w-3.5",
              isWatching
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            )}
          />
        </button>
      )}
    </article>
  );
});

/** Abbr · record · line on one compact row so both sides stay the same height. */
function SideMeta({
  align,
  abbr,
  record,
  line,
  isFavored,
}: {
  align: "left" | "right";
  abbr: string;
  record?: string;
  line?: string | null;
  isFavored?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[1.25rem] flex-wrap items-baseline gap-x-1.5 gap-y-0 text-xs tabular-nums leading-none",
        align === "right" && "justify-end text-right"
      )}
    >
      <span className="font-semibold uppercase tracking-wide text-muted-foreground">
        {abbr}
      </span>
      {record && (
        <span className="text-muted-foreground/80">{record}</span>
      )}
      {line ? (
        <span
          className={cn(
            "font-semibold",
            isFavored ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {line}
        </span>
      ) : (
        // Keep row height when a side has no market.
        <span className="invisible font-semibold" aria-hidden>
          PK
        </span>
      )}
    </div>
  );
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

  const channels = [game.broadcast, ...(game.streaming ?? [])].filter(
    Boolean
  );
  if (channels.length > 0) {
    facts.push(
      <span key="tv" title={channels.join(", ")}>
        <Tv className="mr-0.5 h-3 w-3 shrink-0" />
        <span className="max-w-[6.5rem] truncate sm:max-w-[9rem]">
          {channels.join(" · ")}
        </span>
      </span>
    );
  }

  if (game.venue_name) {
    facts.push(
      <span
        key="venue"
        className="min-w-0"
        title={[game.venue_name, game.venue_city].filter(Boolean).join(" · ")}
      >
        <MapPin className="mr-0.5 h-3 w-3 shrink-0" />
        <span className="max-w-[6.5rem] truncate sm:max-w-[9rem]">
          {game.venue_name}
        </span>
      </span>
    );
  }

  if (game.weather) {
    facts.push(<WeatherChip key="weather" weather={game.weather} />);
  }

  return facts;
}
