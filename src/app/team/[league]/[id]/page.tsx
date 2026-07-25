import Link from "next/link";
import { notFound } from "next/navigation";
import { BackHeader } from "@/components/BackHeader";
import { FavoriteTeamButton } from "@/components/FavoriteTeamButton";
import { GameCard } from "@/components/GameCard";
import { NewsList } from "@/components/NewsRail";
import { TeamLogo } from "@/components/TeamLogo";
import { VideoFeed } from "@/components/VideoFeed";
import { SourceNotice } from "@/components/ui";
import { getTeamDetail } from "@/lib/espn";
import { feedSortValue } from "@/lib/format";
import { isLeagueId, LEAGUES } from "@/lib/leagues";
import { getOddsFor } from "@/lib/odds";
import { getVideos } from "@/lib/video";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ league: string; id: string }>;
}

export default async function TeamPage({ params }: PageProps) {
  const { league, id } = await params;
  if (!isLeagueId(league)) notFound();

  const detail = await getTeamDetail(league, id);
  if (!detail.data) notFound();

  const { team, schedule, seasonStats, roster, news, leaders, standing } = detail.data;
  const config = LEAGUES[league];

  const [oddsMap, videos] = await Promise.all([
    getOddsFor(schedule),
    getVideos({
      league,
      subject: team.displayName,
      scope: "team",
      channels: [],
      limit: 12,
    }),
  ]);

  const sorted = [...schedule].sort((a, b) => feedSortValue(a) - feedSortValue(b));

  return (
    <main>
      <BackHeader
        title={team.displayName}
        action={
          <FavoriteTeamButton
            team={{
              league,
              teamId: team.id,
              displayName: team.displayName,
              abbreviation: team.abbreviation,
              logo: team.logo,
            }}
          />
        }
      />

      <SourceNotice source={detail.source} reason={detail.degradedReason} />

      <header
        className="mx-4 flex items-center gap-3.5 rounded-[var(--radius-card)] px-4 py-4"
        style={{
          background: team.color
            ? `linear-gradient(135deg, ${team.color}33, var(--color-surface))`
            : "var(--color-surface)",
        }}
      >
        <TeamLogo team={team} size={56} />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: config.accent }}>
            {config.label}
          </p>
          <h1 className="truncate text-[20px] font-bold leading-tight text-[var(--color-text)]">
            {team.displayName}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-muted)] tabular">
            {team.record ?? "—"}
            {standing ? ` · ${standing}` : ""}
          </p>
        </div>
      </header>

      {seasonStats.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Season stats
          </h2>
          {seasonStats.slice(0, 2).map((group) => (
            <div
              key={group.name}
              className="mb-2 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-line-soft)]"
            >
              {group.stats.slice(0, 6).map((stat) => (
                <div key={stat.label} className="bg-[var(--color-surface)] px-3.5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                    {stat.abbreviation ?? stat.label}
                  </p>
                  <p className="mt-0.5 text-[19px] font-bold text-[var(--color-text)] tabular">
                    {stat.value}
                  </p>
                  {stat.rank ? (
                    <p className="text-[11px] text-[var(--color-faint)] tabular">
                      {ordinalRank(stat.rank)} in league
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </section>
      ) : null}

      {leaders.length ? (
        <section className="px-4 pt-4">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Team leaders
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            {leaders.slice(0, 5).map((leader, index) => (
              <Link
                key={`${leader.player.id}-${index}`}
                href={`/player/${league}/${leader.player.id}`}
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
        </section>
      ) : null}

      {sorted.length ? (
        <section className="pt-5">
          <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Schedule
          </h2>
          <div className="space-y-2.5 px-4">
            {sorted.slice(0, 8).map((event) => (
              <GameCard
                key={event.id}
                event={event}
                odds={oddsMap.get(event.id)}
                leaders={event.leaders}
              />
            ))}
          </div>
        </section>
      ) : null}

      {roster.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Roster
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            {roster.slice(0, 14).map((player) => (
              <Link
                key={player.id}
                href={`/player/${league}/${player.id}`}
                className="flex items-center gap-3 border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0 active:bg-[var(--color-surface-2)]"
              >
                <span className="w-7 shrink-0 text-[12px] font-bold text-[var(--color-faint)] tabular">
                  {player.jersey ? `#${player.jersey}` : "—"}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--color-text)]">
                  {player.name}
                </span>
                <span className="shrink-0 text-[11.5px] text-[var(--color-faint)]">
                  {player.position ?? ""}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {news.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            News
          </h2>
          <NewsList items={news.slice(0, 6)} />
        </section>
      ) : null}

      <div className="pt-6">
        <VideoFeed
          league={league}
          gameSubject={team.displayName}
          initialVideos={videos}
          initialScope="team"
        />
      </div>

      <div className="h-8" />
    </main>
  );
}

function ordinalRank(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = n % 100;
  return `${n}${suffixes[(value - 20) % 10] || suffixes[value] || suffixes[0]}`;
}
