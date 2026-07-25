"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDayLabel, formatTipoff } from "@/lib/format";
import { LEAGUES } from "@/lib/leagues";
import type { GameDetail, OddsLine, VideoItem } from "@/lib/types";
import { isMatch } from "@/lib/types";
import { NewsList } from "./NewsRail";
import { OddsStrip } from "./OddsStrip";
import { TeamLogo } from "./TeamLogo";
import { VideoFeed } from "./VideoFeed";
import { LiveBadge } from "./ui";

/**
 * The full game breakdown, on one page.
 *
 * Deliberately a single scroll with a sticky section nav rather than nested
 * tabs: every breakdown is reachable in one tap from here, and scrolling past
 * something still shows it to you. Sections that have no data for a given sport
 * (no play-by-play in golf, no box score before tip) drop out of the nav
 * entirely instead of rendering an empty shell.
 */
export function GameDetailClient({
  detail,
  odds,
  videos,
}: {
  detail: GameDetail;
  odds?: OddsLine;
  videos: VideoItem[];
}) {
  const { event } = detail;
  const league = LEAGUES[event.league];
  const match = isMatch(event) ? event : null;

  const sections = [
    { id: "overview", label: "Overview", show: true },
    { id: "leaderboard", label: "Leaderboard", show: !!detail.fullLeaderboard?.length },
    { id: "odds", label: "Odds", show: !!odds && !!match },
    { id: "stats", label: "Stats", show: detail.teamBox.length > 0 || detail.playerBox.length > 0 },
    { id: "plays", label: "Plays", show: detail.plays.length > 0 },
    { id: "news", label: "News", show: detail.news.length > 0 },
    { id: "video", label: "Watch", show: true },
  ].filter((section) => section.show);

  const [active, setActive] = useState(sections[0]?.id ?? "overview");
  const navRef = useRef<HTMLDivElement>(null);
  const sectionIds = sections.map((section) => section.id).join(",");

  /**
   * Highlight the section the reader is actually in: the last one whose top has
   * passed under the sticky nav. An IntersectionObserver is the usual reflex
   * here, but it reports whichever sections straddle a band — with a long
   * section above a short one, it keeps naming the long one. Comparing tops
   * directly is both simpler and correct.
   */
  useEffect(() => {
    const ids = sectionIds.split(",").filter(Boolean);
    if (!ids.length) return;

    // Below the sticky nav, with a little slack so a section counts as soon as
    // its heading clears the bar.
    const LINE = 96;
    let frame = 0;

    const update = () => {
      frame = 0;
      let current = ids[0];

      for (const id of ids) {
        const element = document.getElementById(id);
        if (!element) continue;
        if (element.getBoundingClientRect().top - LINE <= 0) current = id;
      }

      // At the very bottom the last section may never cross the line; if the
      // page is scrolled to the end, it's the one being read.
      const atBottom =
        window.innerHeight + window.scrollY >= document.body.scrollHeight - 24;
      if (atBottom) current = ids[ids.length - 1];

      setActive(current);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sectionIds]);

  const away = match?.competitors.find((c) => c.homeAway === "away");
  const home = match?.competitors.find((c) => c.homeAway === "home");

  return (
    <>
      <ScoreHeader detail={detail} />

      <div
        ref={navRef}
        className="sticky top-0 z-30 border-b border-[var(--color-line-soft)] bg-[var(--color-ink)]/95 backdrop-blur-xl"
      >
        <div className="rail flex gap-1 px-4 py-2">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={() => setActive(section.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                active === section.id
                  ? "bg-[var(--color-text)] text-[var(--color-ink)]"
                  : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
              }`}
            >
              {section.label}
            </a>
          ))}
        </div>
      </div>

      <section id="overview" className="scroll-mt-24 pt-4">
        {detail.leaders.length ? (
          <div className="px-4">
            <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
              Leaders
            </h2>
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
              {detail.leaders.slice(0, 6).map((leader, index) => (
                <Link
                  key={`${leader.player.id}-${index}`}
                  href={`/player/${event.league}/${leader.player.id}`}
                  className="flex items-center gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0 active:bg-[var(--color-surface-2)]"
                >
                  <span className="w-12 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                    {leader.displayName}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-[var(--color-text)]">
                    {leader.player.name}
                  </span>
                  <span className="shrink-0 text-[12.5px] text-[var(--color-muted)] tabular">
                    {leader.statLine}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {detail.comparison.length && away && home ? (
          <div className="px-4 pt-5">
            <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
              Team comparison
            </h2>
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--color-line-soft)] px-3.5 py-2">
                <span className="text-[11px] font-bold text-[var(--color-muted)]">
                  {away.team.abbreviation}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[var(--color-faint)]">
                  vs
                </span>
                <span className="text-[11px] font-bold text-[var(--color-muted)]">
                  {home.team.abbreviation}
                </span>
              </div>
              {detail.comparison.slice(0, 9).map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2 last:border-0"
                >
                  <span className="w-14 text-[13px] font-bold text-[var(--color-text)] tabular">
                    {row.away}
                  </span>
                  <span className="flex-1 text-center text-[11.5px] text-[var(--color-faint)]">
                    {row.label}
                  </span>
                  <span className="w-14 text-right text-[13px] font-bold text-[var(--color-text)] tabular">
                    {row.home}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {detail.injuries.length ? (
          <div className="px-4 pt-5">
            <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
              Injury report
            </h2>
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
              {detail.injuries.slice(0, 8).map((injury, index) => (
                <div
                  key={`${injury.player}-${index}`}
                  className="flex items-center justify-between border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0"
                >
                  <span className="text-[13px] text-[var(--color-text)]">{injury.player}</span>
                  <span className="flex items-center gap-2">
                    {injury.detail ? (
                      <span className="text-[11.5px] text-[var(--color-faint)]">
                        {injury.detail}
                      </span>
                    ) : null}
                    <span className="rounded bg-[var(--color-surface-3)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--color-warn)]">
                      {injury.status}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {detail.headToHead.length ? (
          <div className="px-4 pt-5">
            <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
              Recent meetings
            </h2>
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
              {detail.headToHead.slice(0, 5).map((game) => (
                <div
                  key={game.id}
                  className="flex items-center justify-between border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0"
                >
                  <span className="text-[13px] font-medium text-[var(--color-text)] tabular">
                    {game.summary}
                  </span>
                  <span className="text-[11.5px] text-[var(--color-faint)]">
                    {game.date ? formatDayLabel(game.date) : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {detail.fullLeaderboard?.length ? (
        <section id="leaderboard" className="scroll-mt-24 px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Leaderboard
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            <div className="flex items-center gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
              <span className="w-8">Pos</span>
              <span className="flex-1">Player</span>
              <span className="w-10 text-right">Thru</span>
              <span className="w-12 text-right">Today</span>
              <span className="w-12 text-right">Total</span>
            </div>
            {detail.fullLeaderboard.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0"
              >
                <span className="w-8 text-[12px] font-bold text-[var(--color-faint)] tabular">
                  {entry.position}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--color-text)]">
                  {entry.name}
                </span>
                <span className="w-10 text-right text-[12px] text-[var(--color-muted)] tabular">
                  {entry.thru ?? "—"}
                </span>
                <span className="w-12 text-right text-[12px] text-[var(--color-muted)] tabular">
                  {entry.today ?? "—"}
                </span>
                <span
                  className={`w-12 text-right text-[13.5px] font-bold tabular ${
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
        </section>
      ) : null}

      {odds && match ? (
        <section id="odds" className="scroll-mt-24 px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Betting
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)] pb-2">
            <OddsStrip odds={odds} event={match} />
            {odds.homeWinProbability !== undefined && home && away ? (
              <div className="px-3.5 pb-1 pt-2">
                <div className="flex items-center justify-between pb-1.5 text-[11px] text-[var(--color-faint)]">
                  <span>{away.team.abbreviation} {Math.round((1 - odds.homeWinProbability) * 100)}%</span>
                  <span className="text-[10px] uppercase tracking-wider">Implied win probability</span>
                  <span>{home.team.abbreviation} {Math.round(odds.homeWinProbability * 100)}%</span>
                </div>
                <div className="flex h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-3)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${(1 - odds.homeWinProbability) * 100}%`,
                      background: away.team.color ?? "var(--color-accent)",
                    }}
                  />
                  <div
                    className="h-full flex-1"
                    style={{ background: home.team.color ?? "var(--color-live)" }}
                  />
                </div>
                <p className="pt-2 text-[10.5px] leading-relaxed text-[var(--color-faint)]">
                  Implied probability includes the book&apos;s margin, so the two sides sum to more
                  than 100%.
                </p>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {detail.teamBox.length || detail.playerBox.length ? (
        <section id="stats" className="scroll-mt-24 px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Box score
          </h2>

          {detail.teamBox.length ? (
            <div className="mb-3 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
              {detail.teamBox[0].groups[0]?.stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="flex items-center justify-between gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2 last:border-0"
                >
                  <span className="w-14 text-[13px] font-bold text-[var(--color-text)] tabular">
                    {stat.value}
                  </span>
                  <span className="flex-1 text-center text-[11.5px] text-[var(--color-faint)]">
                    {stat.label}
                  </span>
                  <span className="w-14 text-right text-[13px] font-bold text-[var(--color-text)] tabular">
                    {detail.teamBox[1]?.groups[0]?.stats[index]?.value ?? "—"}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {detail.playerBox.map((group) => (
            <div key={`${group.teamId}-${group.name}`} className="mb-3">
              <p className="pb-1.5 text-[12px] font-bold text-[var(--color-muted)]">{group.name}</p>
              <div className="hscroll overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
                <table className="w-full min-w-[420px] border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line-soft)]">
                      <th className="sticky left-0 bg-[var(--color-surface)] px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                        Player
                      </th>
                      {group.columns.map((column) => (
                        <th
                          key={column}
                          className="px-2 py-2 text-right text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.player.id} className="border-b border-[var(--color-line-soft)] last:border-0">
                        <td className="sticky left-0 bg-[var(--color-surface)] px-3 py-2">
                          <Link
                            href={`/player/${event.league}/${row.player.id}`}
                            className="text-[12.5px] font-medium text-[var(--color-text)]"
                          >
                            {row.player.shortName ?? row.player.name}
                          </Link>
                        </td>
                        {row.values.map((value, index) => (
                          <td
                            key={index}
                            className="px-2 py-2 text-right text-[12.5px] text-[var(--color-muted)] tabular"
                          >
                            {value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {detail.plays.length ? (
        <section id="plays" className="scroll-mt-24 px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Play by play
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            {detail.plays.slice(0, 25).map((play) => (
              <div
                key={play.id}
                className={`flex gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0 ${
                  play.scoringPlay ? "bg-[var(--color-live)]/6" : ""
                }`}
              >
                <span className="w-11 shrink-0 text-[11px] text-[var(--color-faint)] tabular">
                  {play.period ? `${league.periodLabel}${play.period}` : ""}
                  {play.clock ? ` ${play.clock}` : ""}
                </span>
                <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-[var(--color-muted)]">
                  {play.text}
                </span>
                {play.scoreAfter ? (
                  <span className="shrink-0 text-[11.5px] font-bold text-[var(--color-text)] tabular">
                    {play.scoreAfter}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {detail.news.length ? (
        <section id="news" className="scroll-mt-24 px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            News
          </h2>
          <NewsList items={detail.news.slice(0, 6)} />
        </section>
      ) : null}

      <div className="pt-6">
        <VideoFeed
          league={event.league}
          gameSubject={
            match && away && home ? `${away.team.name} vs ${home.team.name}` : event.name
          }
          teamSubject={home?.team.displayName}
          initialVideos={videos}
        />
      </div>

      <div className="h-8" />
    </>
  );
}

function ScoreHeader({ detail }: { detail: GameDetail }) {
  const { event } = detail;
  const league = LEAGUES[event.league];

  if (!isMatch(event)) {
    return (
      <div className="px-4 pb-3 pt-1">
        <div className="flex items-center gap-2 pb-1.5">
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{ background: `${league.accent}24`, color: league.accent }}
          >
            {league.label}
          </span>
          <LiveBadge status={event.status} />
        </div>
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--color-text)]">
          {event.name}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--color-muted)]">
          {event.courseName}
          {event.purse ? ` · ${event.purse}` : ""}
        </p>
      </div>
    );
  }

  const away = event.competitors.find((c) => c.homeAway === "away")!;
  const home = event.competitors.find((c) => c.homeAway === "home")!;
  const showScore = event.status.state !== "pre";

  return (
    <div className="px-4 pb-4 pt-1">
      <div className="flex items-center justify-center gap-2 pb-3">
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{ background: `${league.accent}24`, color: league.accent }}
        >
          {league.label}
        </span>
        <LiveBadge status={event.status} />
        {event.broadcasts[0] ? (
          <span className="text-[11px] text-[var(--color-faint)]">
            {event.broadcasts[0].network}
          </span>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        {[away, home].map((competitor) => (
          <Link
            key={competitor.homeAway}
            href={`/team/${event.league}/${competitor.team.id}`}
            className="flex flex-1 flex-col items-center gap-1.5 active:opacity-70"
          >
            <TeamLogo team={competitor.team} size={52} />
            <span className="text-center text-[13px] font-semibold leading-tight text-[var(--color-text)]">
              {competitor.team.name}
            </span>
            {competitor.team.record ? (
              <span className="text-[11px] text-[var(--color-faint)] tabular">
                {competitor.team.record}
              </span>
            ) : null}
          </Link>
        ))}

        {showScore ? (
          <div className="order-none flex shrink-0 items-center gap-3 px-1">
            <span className="text-[34px] font-bold leading-none text-[var(--color-text)] tabular">
              {away.score ?? "—"}
            </span>
            <span className="text-[var(--color-faint)]">–</span>
            <span className="text-[34px] font-bold leading-none text-[var(--color-text)] tabular">
              {home.score ?? "—"}
            </span>
          </div>
        ) : (
          <div className="flex shrink-0 flex-col items-center px-2">
            <span className="text-[17px] font-bold text-[var(--color-text)] tabular">
              {formatTipoff(event.status.startsAt)}
            </span>
            <span className="text-[11px] text-[var(--color-faint)]">
              {formatDayLabel(event.status.startsAt)}
            </span>
          </div>
        )}
      </div>

      {/* Line score — quarters, innings or periods. */}
      {showScore && away.lineScores?.length ? (
        <div className="hscroll mt-4 rounded-xl border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
          <table className="w-full min-w-[280px]">
            <thead>
              <tr className="border-b border-[var(--color-line-soft)]">
                <th className="px-3 py-1.5 text-left text-[10px] font-bold uppercase text-[var(--color-faint)]" />
                {away.lineScores.map((_, index) => (
                  <th
                    key={index}
                    className="px-2 py-1.5 text-center text-[10px] font-bold uppercase text-[var(--color-faint)]"
                  >
                    {league.periodLabel}
                    {index + 1}
                  </th>
                ))}
                <th className="px-3 py-1.5 text-center text-[10px] font-bold uppercase text-[var(--color-faint)]">
                  T
                </th>
              </tr>
            </thead>
            <tbody>
              {[away, home].map((competitor) => (
                <tr key={competitor.homeAway} className="border-b border-[var(--color-line-soft)] last:border-0">
                  <td className="px-3 py-1.5 text-[12px] font-bold text-[var(--color-text)]">
                    {competitor.team.abbreviation}
                  </td>
                  {(competitor.lineScores ?? []).map((value, index) => (
                    <td
                      key={index}
                      className="px-2 py-1.5 text-center text-[12px] text-[var(--color-muted)] tabular"
                    >
                      {value}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-center text-[12.5px] font-bold text-[var(--color-text)] tabular">
                    {competitor.score ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {event.venue?.name ? (
        <p className="pt-3 text-center text-[11.5px] text-[var(--color-faint)]">
          {event.venue.name}
          {event.venue.city ? ` · ${event.venue.city}` : ""}
        </p>
      ) : null}
    </div>
  );
}
