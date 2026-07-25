import Link from "next/link";
import { Suspense } from "react";
import { DaySwitcher } from "@/components/DaySwitcher";
import { GameCard } from "@/components/GameCard";
import { Skeleton, SourceNotice, EmptyState } from "@/components/ui";
import { getScoreboard, getStandings } from "@/lib/espn";
import { ALL_LEAGUES, isLeagueId, LEAGUES } from "@/lib/leagues";
import { getOddsFor } from "@/lib/odds";
import { readPreferences } from "@/lib/prefs.server";
import { feedSortValue } from "@/lib/format";
import type { LeagueId } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ league?: string; day?: string }>;
}

/**
 * Single-league view with standings — the counterpart to the All feed. The
 * league rail is server-linked (not client state) so any league on any day is a
 * URL you can share or bookmark.
 */
export default async function ScoresPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const prefs = await readPreferences();

  const requested = params.league ?? "";
  const league: LeagueId = isLeagueId(requested) ? requested : (prefs.leagues[0] ?? "nfl");
  const dayOffset = clampDay(Number(params.day ?? 0));

  // Followed leagues first, then everything else — the rail stays useful
  // without hiding the leagues you haven't picked.
  const ordered = [
    ...ALL_LEAGUES.filter((config) => prefs.leagues.includes(config.id)),
    ...ALL_LEAGUES.filter((config) => !prefs.leagues.includes(config.id)),
  ];

  return (
    <main>
      <header className="flex items-center justify-between px-4 pb-1 pt-3">
        <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
          Scores
        </h1>
        <DaySwitcher basePath="/scores" dayOffset={dayOffset} extraParams={{ league }} />
      </header>

      <div className="sticky top-0 z-30 border-b border-[var(--color-line-soft)] bg-[var(--color-ink)]/95 backdrop-blur-xl">
        <div className="rail flex gap-1.5 px-4 py-2">
          {ordered.map((config) => {
            const active = config.id === league;
            const query = new URLSearchParams({ league: config.id });
            if (dayOffset !== 0) query.set("day", String(dayOffset));

            return (
              <Link
                key={config.id}
                href={`/scores?${query}`}
                aria-current={active ? "page" : undefined}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors"
                style={
                  active
                    ? { background: config.accent, color: "#fff" }
                    : { background: "var(--color-surface-2)", color: "var(--color-muted)" }
                }
              >
                {config.label}
              </Link>
            );
          })}
        </div>
      </div>

      <Suspense key={`${league}-${dayOffset}`} fallback={<ScoresSkeleton />}>
        <ScoresContent league={league} dayOffset={dayOffset} showOdds={prefs.showOdds} />
      </Suspense>
    </main>
  );
}

async function ScoresContent({
  league,
  dayOffset,
  showOdds,
}: {
  league: LeagueId;
  dayOffset: number;
  showOdds: boolean;
}) {
  const [scoreboard, standings] = await Promise.all([
    getScoreboard(league, dayOffset),
    getStandings(league).catch(() => null),
  ]);

  const events = [...scoreboard.data].sort((a, b) => feedSortValue(a) - feedSortValue(b));
  const oddsMap = showOdds ? await getOddsFor(events) : new Map();

  return (
    <>
      <div className="pt-3">
        <SourceNotice source={scoreboard.source} reason={scoreboard.degradedReason} />
      </div>

      {events.length ? (
        <div className="space-y-2.5 px-4 pt-1">
          {events.map((event) => (
            <GameCard
              key={event.id}
              event={event}
              odds={oddsMap.get(event.id)}
              leaders={event.leaders}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={`No ${LEAGUES[league].label} games`}
          hint="Try another day using the arrows above."
        />
      )}

      {standings?.data.length ? (
        <section className="px-4 pt-6">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Standings
          </h2>
          {standings.data.slice(0, 4).map((group) => (
            <div key={group.name} className="mb-3">
              <p className="pb-1.5 text-[12px] font-semibold text-[var(--color-muted)]">
                {group.name}
              </p>
              <div className="hscroll overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
                <table className="w-full min-w-[320px]">
                  <thead>
                    <tr className="border-b border-[var(--color-line-soft)]">
                      <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                        Team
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
                    {group.rows.slice(0, 16).map((row) => (
                      <tr
                        key={row.team.id}
                        className="border-b border-[var(--color-line-soft)] last:border-0"
                      >
                        <td className="px-3 py-2">
                          <Link
                            href={`/team/${league}/${row.team.id}`}
                            className="text-[12.5px] font-medium text-[var(--color-text)]"
                          >
                            {row.team.abbreviation}
                          </Link>
                        </td>
                        {row.stats.map((stat, index) => (
                          <td
                            key={index}
                            className="px-2 py-2 text-right text-[12.5px] text-[var(--color-muted)] tabular"
                          >
                            {stat.value}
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

      <div className="h-6" />
    </>
  );
}

function ScoresSkeleton() {
  return (
    <div className="space-y-2.5 px-4 pt-4">
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-[132px] rounded-[var(--radius-card)]" />
      ))}
    </div>
  );
}

function clampDay(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(-14, Math.min(14, Math.trunc(value)));
}
