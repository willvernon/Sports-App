"use client";

import { memo } from "react";
import Link from "next/link";
import { MapPin, Star, Tv } from "lucide-react";
import type { Game, League, Team } from "@/lib/types";
import { formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { favoredSide, resolveConsensus, spreadForSide } from "@/lib/betting/consensus";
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
  onToggleWatch?: () => void;
  /** Prefer href so middle-click / open-in-new-tab / share work. */
  href?: string;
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
  if (game.status === "final") return { text: "Final" };
  if (game.status === "postponed") return { text: "Postponed" };
  if (game.status === "cancelled") return { text: "Cancelled" };
  return { text: formatTime(game.scheduled_date) };
}

/**
 * The at-a-glance game card.
 *
 * Everything a card can answer without a tap: when, where, on what channel, in
 * what weather, what the line is, who the market likes and by how much. The
 * goal is that opening the game is a choice, not a requirement.
 *
 * Restraint is deliberate — team colours only in the probability bar, no
 * green/red, no calls to action. This is a scoreboard that happens to know the
 * betting market, not a sportsbook.
 */
export const GameCard = memo(function GameCard({
  game,
  isWatching = false,
  onToggleWatch,
  href,
  onClick,
  showLeagueBadge = true,
}: GameCardProps) {
  const status = statusRight(game);
  const showScores = game.status === "live" || game.status === "final";
  const isFinal = game.status === "final";

  const away = game.away_team;
  const home = game.home_team;
  const awayAbbr = away?.abbreviation || "TBD";
  const homeAbbr = home?.abbreviation || "TBD";

  const special = game.special_type;
  const specialLabel = special ? getSpecialTypeLabel(special, game.league) : null;
  const openLabel = `${awayAbbr} at ${homeAbbr}${specialLabel ? `, ${specialLabel}` : ""}`;

  const favored = game.status === "scheduled" ? favoredSide(game) : null;
  const consensus = game.status === "scheduled" ? resolveConsensus(game) : null;

  // Once a game is over, the winner is the story — dim the loser instead.
  const awayWon = isFinal && (game.away_score ?? 0) > (game.home_score ?? 0);
  const homeWon = isFinal && (game.home_score ?? 0) > (game.away_score ?? 0);

  const facts = buildFacts(game);
  const interactive = Boolean(href || onClick);

  return (
    <article
      className={cn(
        "group relative flex w-full flex-col rounded-2xl bg-white/[0.05] text-left",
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
          prefetch
          onClick={onClick}
        />
      ) : onClick ? (
        <button
          type="button"
          className="absolute inset-0 z-0 rounded-2xl"
          aria-label={openLabel}
          onClick={onClick}
        />
      ) : null}

      {/* Content sits above the full-bleed click target but must not swallow
          its clicks, so it opts out of pointer events; the star opts back in. */}
      <div className="pointer-events-none relative z-10 flex flex-1 flex-col px-4 pb-3 pt-3">
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            {showLeagueBadge && (
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {game.league}
              </span>
            )}
            {special && <SpecialGameBadge type={special} league={game.league} />}
          </div>

          <span
            className={cn(
              "shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums",
              // Reserve room for the star so the status never sits under it.
              onToggleWatch && "mr-9",
              status.live ? "text-red-400" : "text-muted-foreground"
            )}
          >
            {status.live && (
              <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            )}
            {status.text}
          </span>
        </div>

        <TeamRow
          team={away}
          abbr={awayAbbr}
          homeAway="away"
          score={game.away_score}
          record={game.away_record}
          showScore={showScores}
          dimmed={isFinal && !awayWon}
          league={game.league}
          possession={game.possession === "away" && game.status === "live"}
          line={game.status === "scheduled" ? spreadForSide(game, "away") : null}
          isFavored={favored === "away"}
        />

        <div className="h-2" />

        <TeamRow
          team={home}
          abbr={homeAbbr}
          homeAway="home"
          score={game.home_score}
          record={game.home_record}
          showScore={showScores}
          dimmed={isFinal && !homeWon}
          league={game.league}
          possession={game.possession === "home" && game.status === "live"}
          line={game.status === "scheduled" ? spreadForSide(game, "home") : null}
          isFavored={favored === "home"}
        />

        {consensus && (
          <WinProbabilityBar
            consensus={consensus}
            homeTeam={home}
            awayTeam={away}
            className="mt-3"
          />
        )}

        {/* Pushed to the bottom so cards in a grid row align on this rule. */}
        {facts.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/5 pt-2.5 text-[11px] text-muted-foreground [&>*]:flex [&>*]:items-center">
            {facts}
          </div>
        )}
      </div>

      {onToggleWatch && (
        <button
          type="button"
          aria-label={isWatching ? `Unwatch ${openLabel}` : `Watch ${openLabel}`}
          aria-pressed={isWatching}
          onClick={(event) => {
            event.stopPropagation();
            onToggleWatch();
          }}
          className="absolute right-2 top-1.5 z-20 flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10"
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
    </article>
  );
});

/** The bottom metadata row: total, channel, venue, weather. */
function buildFacts(game: Game) {
  const facts: React.ReactNode[] = [];

  if (typeof game.odds_total === "number" && game.status === "scheduled") {
    facts.push(
      <span key="total" className="font-medium tabular-nums text-foreground/70">
        O/U {game.odds_total}
      </span>
    );
  }

  const channels = [game.broadcast, ...(game.streaming ?? [])].filter(Boolean);
  if (channels.length > 0) {
    facts.push(
      <span key="tv" title={channels.join(", ")}>
        <Tv className="mr-1 h-3.5 w-3.5" />
        <span className="truncate">{channels.join(" · ")}</span>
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
        <MapPin className="mr-1 h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{game.venue_name}</span>
      </span>
    );
  }

  if (game.weather) {
    facts.push(<WeatherChip key="weather" weather={game.weather} />);
  }

  return facts;
}

function TeamRow({
  team,
  abbr,
  homeAway,
  score,
  record,
  showScore,
  dimmed,
  league,
  possession,
  line,
  isFavored,
}: {
  team?: Team;
  abbr: string;
  homeAway: "home" | "away";
  score?: number;
  record?: string;
  showScore: boolean;
  dimmed?: boolean;
  league: League;
  possession?: boolean;
  line?: string | null;
  isFavored?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2", dimmed && "opacity-55")}>
      {/*
        Site marker, in the "AWAY @ HOME" convention: the `@` sits on the home
        row because that's the team being visited. It gets its own fixed-width
        column so both rows stay aligned — putting it inline would shift the
        logos relative to each other.
      */}
      <span
        aria-hidden="true"
        className="w-3 shrink-0 text-center text-[13px] font-semibold leading-none text-muted-foreground"
      >
        {homeAway === "home" ? "@" : ""}
      </span>

      <span className="sr-only">{homeAway === "home" ? "Home:" : "Away:"}</span>

      <TeamLogo team={team} size={32} />

      <div className="ml-1 min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[15px] font-semibold tracking-tight">
            {team?.name ?? abbr}
          </span>
          {possession && <PossessionIndicator league={league} size={12} />}
        </div>
        {record && (
          <div className="text-xs tabular-nums text-muted-foreground">
            {record}
          </div>
        )}
      </div>

      {!showScore && line && (
        <span
          className={cn(
            "shrink-0 text-xs font-semibold tabular-nums",
            // The favourite's number carries the signal, so it gets the
            // foreground weight and the underdog's recedes.
            isFavored ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {line}
        </span>
      )}

      {showScore && (
        <span className="min-w-[2ch] shrink-0 text-right text-xl font-bold tabular-nums tracking-tight">
          {score ?? 0}
        </span>
      )}
    </div>
  );
}
