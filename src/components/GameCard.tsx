"use client";

import Link from "next/link";
import { useState } from "react";
import { LEAGUES } from "@/lib/leagues";
import { formatTipoff } from "@/lib/format";
import type { EventLeader, OddsLine, SportEvent } from "@/lib/types";
import { isMatch } from "@/lib/types";
import { ChevronDownIcon, PlayIcon, StarIcon } from "./icons";
import { OddsInline, OddsStrip } from "./OddsStrip";
import { usePreferences } from "./PreferencesProvider";
import { TeamLogo } from "./TeamLogo";
import { LiveBadge } from "./ui";

/**
 * The feed card, and the heart of the "minimum clicks" goal.
 *
 * Three depths, and only the third leaves the feed:
 *   0 taps — score, clock, network and the headline betting line are on the face
 *   1 tap  — expand in place for the full lines, leaders and last play
 *   1 tap  — the score line itself opens the full game breakdown
 *
 * Expanding does not navigate, so you can scan a whole slate's odds without
 * losing your place in the feed.
 *
 * The header star is one-time Watching (this game only). Team Follow lives in
 * the expanded QuickActions row — lasting fandom, not a single matchup.
 */
export function GameCard({
  event,
  odds,
  leaders,
  defaultExpanded = false,
}: {
  event: SportEvent;
  odds?: OddsLine;
  leaders?: EventLeader[];
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { toggleWatch, isWatching } = usePreferences();
  const league = LEAGUES[event.league];
  const href = `/game/${event.league}/${event.id}`;
  const watching = isWatching(event.league, event.id);

  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
      <header className="flex items-center justify-between gap-2 px-3.5 pb-1.5 pt-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{ background: `${league.accent}24`, color: league.accent }}
          >
            {league.label}
          </span>
          {event.seasonPhase ? (
            <span className="truncate text-[11px] text-[var(--color-faint)]">
              {event.seasonPhase}
            </span>
          ) : null}
          {event.broadcasts[0] ? (
            <span className="shrink-0 text-[11px] text-[var(--color-faint)]">
              {event.broadcasts[0].network}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() =>
              toggleWatch({
                league: event.league,
                eventId: event.id,
                startsAt: event.status.startsAt,
                shortName: event.shortName || event.name,
                state: event.status.state,
              })
            }
            aria-pressed={watching}
            aria-label={
              watching
                ? `Stop watching ${event.shortName || event.name}`
                : `Watch ${event.shortName || event.name}`
            }
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:bg-[var(--color-surface-2)] ${
              watching ? "text-[var(--color-warn)]" : "text-[var(--color-muted)]"
            }`}
          >
            <StarIcon className="h-4 w-4" filled={watching} />
          </button>
          <LiveBadge status={event.status} />
        </div>
      </header>

      <Link href={href} className="block active:bg-[var(--color-surface-2)]">
        {isMatch(event) ? (
          <MatchBody event={event} />
        ) : (
          <FieldBody event={event} />
        )}
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--color-line-soft)] px-3.5 py-2">
        {isMatch(event) ? <OddsInline odds={odds} event={event} /> : null}
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded ? "Hide details" : "Show details"}
          className="ml-auto flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-[var(--color-muted)] active:bg-[var(--color-surface-2)]"
        >
          {expanded ? "Less" : "More"}
          <ChevronDownIcon
            className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      <div className="collapse-grid" data-open={expanded}>
        <div>
          <div className="border-t border-[var(--color-line-soft)] bg-[var(--color-ink)]/40">
            {isMatch(event) && odds ? <OddsStrip odds={odds} event={event} /> : null}

            {leaders?.length ? <LeaderRail leaders={leaders} league={event.league} /> : null}

            {isMatch(event) && event.lastPlay ? (
              <div className="border-t border-[var(--color-line-soft)] px-3.5 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                  Last play
                </p>
                <p className="mt-1 text-[12.5px] leading-snug text-[var(--color-muted)]">
                  {event.lastPlay}
                </p>
              </div>
            ) : null}

            <QuickActions event={event} />
          </div>
        </div>
      </div>
    </article>
  );
}

function MatchBody({ event }: { event: Extract<SportEvent, { shape: "match" }> }) {
  const showScore = event.status.state !== "pre";
  const ordered = [...event.competitors].sort((a, b) => (a.homeAway === "away" ? -1 : 1));

  return (
    <div className="px-3.5 pb-2 pt-1">
      {ordered.map((competitor) => {
        const { team } = competitor;
        // Dim the loser once a game is final so the winner reads instantly.
        const dimmed = event.status.state === "final" && !competitor.winner;

        return (
          <div key={`${team.id}-${competitor.homeAway}`} className="flex items-center gap-2.5 py-1.5">
            <TeamLogo team={team} size={30} />

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-1.5">
                {team.rank ? (
                  <span className="text-[10px] font-bold text-[var(--color-warn)] tabular">
                    {team.rank}
                  </span>
                ) : null}
                <span
                  className={`truncate text-[15px] font-semibold ${
                    dimmed ? "text-[var(--color-muted)]" : "text-[var(--color-text)]"
                  }`}
                >
                  {team.name}
                </span>
              </div>
              {team.record ? (
                <span className="text-[11px] text-[var(--color-faint)] tabular">{team.record}</span>
              ) : null}
            </div>

            {showScore ? (
              <span
                className={`text-[19px] font-bold tabular ${
                  dimmed ? "text-[var(--color-muted)]" : "text-[var(--color-text)]"
                }`}
              >
                {competitor.score ?? "—"}
              </span>
            ) : (
              <span className="text-[12px] font-semibold text-[var(--color-faint)] tabular">
                {competitor.homeAway === "away" ? "" : formatTipoff(event.status.startsAt)}
              </span>
            )}
          </div>
        );
      })}

      {event.situation ? (
        <p className="pb-1 pt-0.5 text-[11.5px] font-medium text-[var(--color-live)]">
          {event.situation}
        </p>
      ) : null}
    </div>
  );
}

/** Golf: the card shows the top of the leaderboard rather than two teams. */
function FieldBody({ event }: { event: Extract<SportEvent, { shape: "field" }> }) {
  const top = event.leaderboard.slice(0, 3);

  return (
    <div className="px-3.5 pb-2 pt-1">
      <p className="text-[15px] font-semibold text-[var(--color-text)]">{event.name}</p>
      {event.courseName ? (
        <p className="mb-1.5 text-[11px] text-[var(--color-faint)]">
          {event.courseName}
          {event.purse ? ` · ${event.purse}` : ""}
        </p>
      ) : null}

      {top.length ? (
        <div className="mt-1.5 space-y-1">
          {top.map((entry) => (
            <div key={entry.id} className="flex items-center gap-2.5">
              <span className="w-7 text-[11px] font-bold text-[var(--color-faint)] tabular">
                {entry.position}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--color-text)]">
                {entry.name}
              </span>
              {entry.thru ? (
                <span className="text-[11px] text-[var(--color-faint)] tabular">{entry.thru}</span>
              ) : null}
              <span
                className={`w-9 text-right text-[14px] font-bold tabular ${
                  entry.score.startsWith("-")
                    ? "text-[var(--color-live)]"
                    : "text-[var(--color-text)]"
                }`}
              >
                {entry.score}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-2 text-[12px] text-[var(--color-faint)]">Tee times to come</p>
      )}
    </div>
  );
}

function LeaderRail({ leaders, league }: { leaders: EventLeader[]; league: SportEvent["league"] }) {
  return (
    <div className="border-t border-[var(--color-line-soft)] px-3.5 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
        Leaders
      </p>
      <div className="mt-1.5 space-y-1.5">
        {leaders.slice(0, 4).map((leader, index) => (
          <Link
            key={`${leader.player.id}-${leader.category}-${index}`}
            href={`/player/${league}/${leader.player.id}`}
            className="flex items-center gap-2 active:opacity-70"
          >
            <span className="w-11 shrink-0 text-[10px] font-bold uppercase text-[var(--color-faint)]">
              {leader.displayName}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[var(--color-text)]">
              {leader.player.name}
            </span>
            <span className="shrink-0 text-[12px] text-[var(--color-muted)] tabular">
              {leader.statLine}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * The expanded card's action row. These are the destinations people actually
 * want next, promoted out of the detail page so they cost one tap, not two.
 */
function QuickActions({ event }: { event: SportEvent }) {
  const { toggleTeam, isFavoriteTeam } = usePreferences();
  const home = isMatch(event) ? event.competitors.find((c) => c.homeAway === "home")?.team : undefined;
  const favorited = home ? isFavoriteTeam(event.league, home.id) : false;

  return (
    <div className="flex items-center gap-1.5 border-t border-[var(--color-line-soft)] px-3 py-2">
      <Link
        href={`/game/${event.league}/${event.id}`}
        className="flex-1 rounded-lg bg-[var(--color-surface-2)] py-2 text-center text-[12px] font-semibold text-[var(--color-text)] active:bg-[var(--color-surface-3)]"
      >
        Full breakdown
      </Link>

      <Link
        href={`/game/${event.league}/${event.id}#video`}
        className="flex items-center gap-1.5 rounded-lg bg-[var(--color-surface-2)] px-3 py-2 text-[12px] font-semibold text-[var(--color-text)] active:bg-[var(--color-surface-3)]"
      >
        <PlayIcon className="h-3.5 w-3.5" />
        Clips
      </Link>

      {home ? (
        <button
          type="button"
          onClick={() =>
            toggleTeam({
              league: event.league,
              teamId: home.id,
              displayName: home.displayName,
              abbreviation: home.abbreviation,
              logo: home.logo,
            })
          }
          aria-pressed={favorited}
          aria-label={favorited ? `Unfollow ${home.displayName}` : `Follow ${home.displayName}`}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-2 text-[12px] font-semibold active:bg-[var(--color-surface-3)] ${
            favorited
              ? "bg-[var(--color-warn)]/15 text-[var(--color-warn)]"
              : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
          }`}
        >
          <StarIcon className="h-4 w-4" filled={favorited} />
          {favorited ? "Following" : "Follow"}
        </button>
      ) : null}
    </div>
  );
}
