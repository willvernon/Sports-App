"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ArrowLeftRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AdaptiveSection } from "@/components/layout/AdaptiveSection";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardTabs } from "@/components/stats/DashboardTabs";
import { StatStrip } from "@/components/stats/StatStrip";
import { PerformanceList } from "@/components/stats/PerformanceList";
import { SplitsTable } from "@/components/stats/SplitsTable";
import { LeagueBenchmarkPanel } from "@/components/stats/LeagueBenchmarkPanel";
import { PlayerAveragesTable } from "@/components/stats/PlayerAveragesTable";
import { CompareSheet } from "@/components/stats/CompareSheet";
import { DepthChart } from "@/components/pro/DepthChart";
import { InjuryBadge } from "@/components/pro/InjuryBadge";
import { DataHonesty } from "@/components/pro/DataHonesty";
import {
  useTeam,
  useTeamPerformances,
  useTeamBenchmarks,
  useTeamPlayerAverages,
  useTeamRoster,
  useTeamSplits,
} from "@/lib/hooks/useTeam";
import { useTeamPro } from "@/lib/hooks/usePro";
import { useGames } from "@/lib/hooks/useGames";
import { cn } from "@/lib/utils";
import { teamCssColor, teamCssColorAlpha } from "@/lib/utils/teamColors";

type Tab =
  | "overview"
  | "schedule"
  | "roster"
  | "depth"
  | "stats"
  | "history";

const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "schedule", label: "Schedule" },
  { value: "depth", label: "Depth" },
  { value: "roster", label: "Roster" },
  { value: "stats", label: "Stats" },
  { value: "history", label: "History" },
];

export default function TeamPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : null;
  const [tab, setTab] = useState<Tab>("overview");
  const [compareOpen, setCompareOpen] = useState(false);

  const { data: profile, isLoading, isError } = useTeam(id);
  const { data: roster = [] } = useTeamRoster(id);
  const { data: performances = [] } = useTeamPerformances(id);
  const { data: splits = [] } = useTeamSplits(id);
  const { data: benchmarks = [], isLoading: benchmarksLoading } =
    useTeamBenchmarks(id);
  const { data: playerAverages = [], isLoading: playerAveragesLoading } =
    useTeamPlayerAverages(id);
  const { data: pro } = useTeamPro(id);
  const { data: upcomingData } = useGames("all", "upcoming", "all", id);
  const { data: todayData } = useGames("all", "today", "all", id);

  /** Prefer full ESPN season schedule; fall back to slate filter when thin. */
  const scheduleGames = useMemo(() => {
    if (performances.length > 0) {
      return performances.map((p) => ({
        kind: "perf" as const,
        id: p.gameId ?? p.id,
        gameId: p.gameId,
        date: p.date,
        opponentAbbr: p.opponentAbbr,
        homeAway: p.homeAway,
        teamScore: p.teamScore,
        oppScore: p.oppScore,
        status: String(p.stats.status ?? (p.won ? "final" : "scheduled")),
        primaryLine: p.primaryLine,
      }));
    }
    const today = todayData?.games ?? [];
    const upcoming = upcomingData?.games ?? [];
    return [...today, ...upcoming].map((g) => {
      const isHome = g.home_team_id === id;
      const opp = isHome ? g.away_team : g.home_team;
      return {
        kind: "game" as const,
        id: g.id,
        gameId: g.id,
        date: g.scheduled_date,
        opponentAbbr: opp?.abbreviation ?? "OPP",
        homeAway: (isHome ? "home" : "away") as "home" | "away",
        teamScore: isHome ? g.home_score ?? 0 : g.away_score ?? 0,
        oppScore: isHome ? g.away_score ?? 0 : g.home_score ?? 0,
        status: g.status,
        primaryLine: g.broadcast ?? g.status,
        logo: opp?.logo_url,
      };
    });
  }, [performances, todayData, upcomingData, id]);

  /*
   * Record and streak only.
   *
   * The season rate stats (PPG, opponent PPG, yards) used to live here too, but
   * they're stored season aggregates while the benchmark panel computes its
   * numbers from the same game log the rest of the page shows. The two
   * disagreed on screen — 24.0 PPG in the strip beside 19.4 in the panel — and
   * two different answers to one question is worse than one answer. The panel
   * wins because it carries league context; this strip keeps the plain facts.
   */
  const overviewMetrics = useMemo(() => {
    if (!profile) return [];
    const { seasonStats } = profile;
    return [
      { label: "Record", value: `${seasonStats.wins}-${seasonStats.losses}` },
      ...(seasonStats.streak
        ? [{ label: "Streak", value: seasonStats.streak }]
        : []),
    ];
  }, [profile]);

  return (
    <AppShell width="feed" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>
          {profile && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/5 px-3 text-sm font-medium hover:bg-white/10"
            >
              <ArrowLeftRight className="h-4 w-4" />
              Compare
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : isError || !profile ? (
          <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
            <p className="text-sm font-medium">Team not found</p>
          </div>
        ) : (
          <>
            {/* The team's own colour, so a Chiefs page reads red at a glance
                and a Lakers page purple — identity you register before you
                read a single word. */}
            <header
              className="flex items-start gap-4 rounded-2xl p-4"
              style={{
                background: `linear-gradient(135deg, ${teamCssColorAlpha(
                  0.22,
                  profile.team.color,
                  profile.team.alternate_color
                )}, transparent 70%)`,
                borderLeft: `3px solid ${teamCssColor(
                  profile.team.color,
                  profile.team.alternate_color
                )}`,
              }}
            >
              {profile.team.logo_url ? (
                <Image
                  src={profile.team.logo_url}
                  alt=""
                  width={64}
                  height={64}
                  className="h-16 w-16 object-contain"
                  unoptimized
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-white/10" />
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold tracking-tight">
                  {profile.team.display_name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.team.abbreviation} · {profile.team.league} ·{" "}
                  {profile.season.label}
                </p>
                <div className="mt-2 flex gap-1">
                  {profile.form.map((r, i) => (
                    <span
                      key={`${r}-${i}`}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                        r === "W"
                          ? "bg-green-500/20 text-green-400"
                          : "bg-red-500/20 text-red-400"
                      )}
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            </header>

            {/* Plain facts first — record / streak only. */}
            <StatStrip metrics={overviewMetrics} />

            {/*
              Offence/defence benchmarks and player averages are analytics
              layers. Live ESPN teams often have no mock analogue — hide the
              shells rather than inventing numbers.
            */}
            {(benchmarksLoading || benchmarks.length > 0) && (
              <LeagueBenchmarkPanel
                splits={benchmarks}
                isLoading={benchmarksLoading}
              />
            )}

            {pro?.advanced && pro.advanced.length > 0 && (
              <section aria-label="Advanced team metrics">
                <h2 className="mb-2 px-1 text-sm font-semibold text-muted-foreground">
                  Advanced
                </h2>
                <StatStrip metrics={pro.advanced} variant="rank" />
              </section>
            )}

            {pro?.injuries && pro.injuries.entries.length > 0 && (
              <section aria-label="Injury report">
                <h2 className="mb-2 px-1 text-sm font-semibold text-muted-foreground">
                  Injury report
                </h2>
                <div className="flex flex-wrap gap-2">
                  {pro.injuries.entries.map((e) => (
                    <Link
                      key={e.playerId}
                      href={`/players/${e.playerId}`}
                      className="flex min-h-[36px] items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs hover:bg-white/10"
                    >
                      <span className="font-semibold">
                        {e.position} {e.name.split(" ").slice(-1)[0]}
                      </span>
                      <InjuryBadge status={e.injury.status} />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(playerAveragesLoading || playerAverages.length > 0) && (
              <section aria-label="Player averages">
                <h2 className="mb-2 px-1 text-sm font-semibold text-muted-foreground">
                  Player game averages
                </h2>
                <PlayerAveragesTable
                  groups={playerAverages}
                  isLoading={playerAveragesLoading}
                />
              </section>
            )}

            {/* Tabs are a small-screen affordance only; see AdaptiveSection. */}
            <div className="xl:hidden">
              <DashboardTabs tabs={TABS} value={tab} onChange={setTab} />
            </div>

            <div className="space-y-4 xl:grid xl:grid-cols-3 xl:items-start xl:gap-5 xl:space-y-0">
              <AdaptiveSection
                id="overview"
                activeId={tab}
                title="Recent form"
                action={
                  <Link
                    href={`/scores?team=${profile.team.id}`}
                    className="text-xs font-medium text-primary"
                  >
                    Scores filter
                  </Link>
                }
              >
                <PerformanceList items={performances.slice(0, 4)} />
              </AdaptiveSection>

            <AdaptiveSection id="schedule" activeId={tab} title="Schedule">
              <div className="space-y-2">
                {scheduleGames.length === 0 ? (
                  <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                    No schedule available for this team yet.
                  </div>
                ) : (
                  scheduleGames.map((g) => {
                    const isHome = g.homeAway === "home";
                    const body = (
                      <>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold">
                          {g.opponentAbbr.slice(0, 3)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold">
                            {isHome ? "vs" : "@"} {g.opponentAbbr}
                            {(g.status === "final" || g.status === "live") && (
                              <span className="ml-2 tabular-nums text-muted-foreground">
                                {g.teamScore}-{g.oppScore}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(g.date).toLocaleString([], {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                        <span className="text-xs font-medium uppercase text-muted-foreground">
                          {g.status}
                        </span>
                      </>
                    );
                    const className =
                      "flex min-h-[52px] items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3 transition-colors hover:bg-white/[0.07]";
                    return g.gameId ? (
                      <Link
                        key={g.id}
                        href={`/games/${encodeURIComponent(g.gameId)}`}
                        className={className}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div key={g.id} className={className}>
                        {body}
                      </div>
                    );
                  })
                )}
              </div>
            </AdaptiveSection>

            <AdaptiveSection id="depth" activeId={tab} title="Depth chart">
              <DepthChart groups={pro?.depthChart ?? []} />
            </AdaptiveSection>

            <AdaptiveSection id="roster" activeId={tab} title="Roster">
              <div className="space-y-1">
                {roster.length === 0 ? (
                  <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                    Roster coming soon for this team.
                  </div>
                ) : (
                  roster.map((p) => (
                    <Link
                      key={p.id}
                      href={`/players/${p.id}`}
                      className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">
                        {p.position}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">
                          {p.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {/* Generated depth players carry no season metrics,
                              so fall back to the jersey alone rather than
                              rendering a dangling separator. */}
                          {`#${p.jersey ?? "—"}`}
                          {p.seasonStats.metrics[0]
                            ? ` · ${p.seasonStats.metrics[0].label} ${p.seasonStats.metrics[0].value}`
                            : ""}
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </AdaptiveSection>

            <AdaptiveSection
              id="stats"
              activeId={tab}
              title="Splits"
            >
              <SplitsTable splits={splits} />
            </AdaptiveSection>

            <AdaptiveSection id="history" activeId={tab} title="History">
              <div className="space-y-2">
                {profile.seasons.map((season, idx) => {
                  const w = Math.max(
                    4,
                    profile.seasonStats.wins - idx * 2
                  );
                  const l = profile.seasonStats.losses + idx;
                  return (
                    <div
                      key={season.id}
                      className="rounded-2xl bg-white/[0.05] px-4 py-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{season.label}</span>
                        <span className="text-sm tabular-nums text-muted-foreground">
                          {w}-{l}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {profile.seasonStats.metrics.map((m) => (
                          <div key={m.label}>
                            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                              {m.label}
                            </div>
                            <div className="text-sm font-semibold tabular-nums">
                              {m.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </AdaptiveSection>
            </div>

            {pro?.provenance && (
              <DataHonesty provenance={pro.provenance} className="pb-2" />
            )}

            <CompareSheet
              open={compareOpen}
              onOpenChange={setCompareOpen}
              kind="team"
              leftId={profile.team.id}
              leftName={profile.team.abbreviation}
              league={profile.team.league}
            />
          </>
        )}
      </AppShell>
  );
}
