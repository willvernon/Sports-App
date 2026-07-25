import Link from "next/link";
import { notFound } from "next/navigation";
import { BackHeader } from "@/components/BackHeader";
import { NewsList } from "@/components/NewsRail";
import { SourceNotice } from "@/components/ui";
import { getPlayerDetail } from "@/lib/espn";
import { formatDayLabel } from "@/lib/format";
import { isLeagueId, LEAGUES } from "@/lib/leagues";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ league: string; id: string }>;
}

export default async function PlayerPage({ params }: PageProps) {
  const { league, id } = await params;
  if (!isLeagueId(league)) notFound();

  const detail = await getPlayerDetail(league, id);
  if (!detail.data) notFound();

  const { player, bio, seasonStats, gameLog, news } = detail.data;
  const config = LEAGUES[league];

  return (
    <main>
      <BackHeader title={player.name} />
      <SourceNotice source={detail.source} reason={detail.degradedReason} />

      <header className="flex items-center gap-3.5 px-4 pb-1 pt-2">
        {player.headshot ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={player.headshot}
            alt=""
            width={64}
            height={64}
            className="h-16 w-16 rounded-full bg-[var(--color-surface-2)] object-cover"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-surface-2)] text-[20px] font-bold text-[var(--color-muted)]">
            {player.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </span>
        )}

        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: config.accent }}>
            {config.label}
          </p>
          <h1 className="truncate text-[20px] font-bold leading-tight text-[var(--color-text)]">
            {player.name}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-muted)]">
            {[player.position, player.jersey ? `#${player.jersey}` : null]
              .filter(Boolean)
              .join(" · ")}
            {player.teamId && player.teamName ? (
              <>
                {" · "}
                <Link href={`/team/${league}/${player.teamId}`} className="underline underline-offset-2">
                  {player.teamName}
                </Link>
              </>
            ) : null}
          </p>
        </div>
      </header>

      {seasonStats.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            {seasonStats[0].name}
          </h2>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-line-soft)]">
            {seasonStats[0].stats.slice(0, 6).map((stat) => (
              <div key={stat.label} className="bg-[var(--color-surface)] px-3 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                  {stat.abbreviation ?? stat.label}
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[var(--color-text)] tabular">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {bio.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Bio
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            {bio.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between border-b border-[var(--color-line-soft)] px-3.5 py-2.5 last:border-0"
              >
                <span className="text-[12.5px] text-[var(--color-faint)]">{item.label}</span>
                <span className="text-[13px] font-medium text-[var(--color-text)]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {gameLog.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Game log
          </h2>
          <div className="hscroll overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)]">
            <table className="w-full min-w-[420px]">
              <thead>
                <tr className="border-b border-[var(--color-line-soft)]">
                  <th className="sticky left-0 bg-[var(--color-surface)] px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                    Game
                  </th>
                  {gameLog[0].columns.map((column) => (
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
                {gameLog.slice(0, 10).map((row, index) => (
                  <tr key={index} className="border-b border-[var(--color-line-soft)] last:border-0">
                    <td className="sticky left-0 bg-[var(--color-surface)] px-3 py-2">
                      <span className="block text-[12.5px] font-medium text-[var(--color-text)]">
                        {row.opponent}
                      </span>
                      {row.date ? (
                        <span className="block text-[10.5px] text-[var(--color-faint)]">
                          {formatDayLabel(row.date)}
                        </span>
                      ) : null}
                    </td>
                    {row.values.map((value, valueIndex) => (
                      <td
                        key={valueIndex}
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
        </section>
      ) : null}

      {news.length ? (
        <section className="px-4 pt-5">
          <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            News
          </h2>
          <NewsList items={news.slice(0, 5)} />
        </section>
      ) : null}

      <div className="h-8" />
    </main>
  );
}
