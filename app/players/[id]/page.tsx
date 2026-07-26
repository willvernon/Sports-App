"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ArrowLeftRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { AdaptiveSection } from "@/components/layout/AdaptiveSection";
import { DashboardTabs } from "@/components/stats/DashboardTabs";
import { StatStrip } from "@/components/stats/StatStrip";
import { PerformanceList } from "@/components/stats/PerformanceList";
import { SplitsTable } from "@/components/stats/SplitsTable";
import { FantasySeries } from "@/components/stats/FantasySeries";
import { CompareSheet } from "@/components/stats/CompareSheet";
import {
  usePlayer,
  usePlayerCareer,
  usePlayerFantasy,
  usePlayerPerformances,
  usePlayerSplits,
} from "@/lib/hooks/usePlayer";
import type { RankedMetric } from "@/lib/types";
import {
  metricRankSummary,
  metricToneStyles,
} from "@/lib/utils/metricTone";

type Tab = "games" | "splits" | "fantasy" | "career";

const TABS: { value: Tab; label: string }[] = [
  { value: "games", label: "Games" },
  { value: "splits", label: "Splits" },
  { value: "fantasy", label: "Fantasy" },
  { value: "career", label: "Career" },
];

function RankedMetricCell({
  metric,
  position,
}: {
  metric: RankedMetric;
  position?: string;
}) {
  const tone = metricToneStyles(metric.percentile);
  const summary = metricRankSummary(
    metric.label,
    metric.rank,
    metric.poolSize,
    metric.percentile,
    position
  );

  return (
    <div title={summary}>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {metric.label}
      </div>
      <div
        className="text-sm font-semibold tabular-nums"
        style={tone.color ? { color: tone.color } : undefined}
      >
        {metric.value}
      </div>
    </div>
  );
}

export default function PlayerPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : null;
  const [tab, setTab] = useState<Tab>("games");
  const [compareOpen, setCompareOpen] = useState(false);

  const { data: player, isLoading, isError } = usePlayer(id);
  const { data: performances = [], isLoading: perfsLoading } =
    usePlayerPerformances(id);
  const { data: splitsData } = usePlayerSplits(id);
  const { data: fantasy } = usePlayerFantasy(id);
  const { data: career = [] } = usePlayerCareer(id);

  const overviewMetrics = useMemo(() => {
    if (!player) return [];
    return [
      { label: "GP", value: String(player.seasonStats.gamesPlayed) },
      ...player.seasonStats.metrics,
      ...(fantasy
        ? [{ label: "FPTS/G", value: String(fantasy.avgPoints) }]
        : []),
    ];
  }, [player, fantasy]);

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
        {player && (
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
      ) : isError || !player ? (
        <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
          <p className="text-sm font-medium">Player not found</p>
        </div>
      ) : (
        <>
          <header className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold">
              {player.shortName
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold tracking-tight">
                {player.name}
              </h1>
              <Link
                href={`/teams/${player.teamId}`}
                className="mt-1 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                {player.teamLogo && (
                  <Image
                    src={player.teamLogo}
                    alt=""
                    width={20}
                    height={20}
                    className="h-5 w-5 object-contain"
                    unoptimized
                  />
                )}
                <span>
                  {player.position}
                  {player.jersey ? ` · #${player.jersey}` : ""} ·{" "}
                  {player.teamAbbr} · {player.league}
                </span>
              </Link>
            </div>
          </header>

          {/* Season line stays above the fold — never behind a tab. */}
          <StatStrip
            metrics={overviewMetrics}
            position={player.position}
          />

          {/* Tabs are a small-screen affordance only; see AdaptiveSection. */}
          <div className="xl:hidden">
            <DashboardTabs tabs={TABS} value={tab} onChange={setTab} />
          </div>

          {/*
            Desktop: game log left (latest already at top of the sorted log),
            right rail stacks splits / career / fantasy and scrolls on its own.
            Mobile: one section at a time via tabs — no redundant "Latest".
          */}
          <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-5 xl:space-y-0">
            <AdaptiveSection id="games" activeId={tab} title="Game log">
              <PerformanceList
                items={performances}
                emptyLabel={
                  perfsLoading ? "Loading…" : "No performances yet."
                }
              />
            </AdaptiveSection>

            <div className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto xl:pr-1">
              <AdaptiveSection id="splits" activeId={tab} title="Splits">
                <SplitsTable splits={splitsData?.splits ?? []} />
              </AdaptiveSection>

              <AdaptiveSection id="career" activeId={tab} title="Career">
                <div className="space-y-2">
                  {career.length === 0 ? (
                    <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                      No career seasons yet.
                    </div>
                  ) : (
                    career.map((row) => (
                      <div
                        key={row.season.id}
                        className="rounded-2xl bg-white/[0.05] px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-semibold">
                            {row.season.label}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {row.teamAbbr} · {row.gamesPlayed} GP
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {row.metrics.map((m) => (
                            <RankedMetricCell
                              key={m.label}
                              metric={m}
                              position={player.position}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </AdaptiveSection>

              <AdaptiveSection id="fantasy" activeId={tab} title="Fantasy">
                {fantasy ? (
                  <FantasySeries summary={fantasy} />
                ) : (
                  <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                    Fantasy data unavailable.
                  </div>
                )}
              </AdaptiveSection>
            </div>
          </div>

          <CompareSheet
            open={compareOpen}
            onOpenChange={setCompareOpen}
            kind="player"
            leftId={player.id}
            leftName={player.shortName}
            league={player.league}
          />
        </>
      )}
    </AppShell>
  );
}
