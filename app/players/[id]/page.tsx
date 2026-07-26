"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ArrowLeftRight, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { AdaptiveSection } from "@/components/layout/AdaptiveSection";
import { DashboardTabs } from "@/components/stats/DashboardTabs";
import { StatStrip } from "@/components/stats/StatStrip";
import { PerformanceList } from "@/components/stats/PerformanceList";
import { SplitsTable } from "@/components/stats/SplitsTable";
import { FantasySeries } from "@/components/stats/FantasySeries";
import { CareerTable } from "@/components/stats/CareerTable";
import { CompareSheet } from "@/components/stats/CompareSheet";
import { PlayerPropSheet } from "@/components/bets/PlayerPropSheet";
import { NextMatchupCard } from "@/components/pro/NextMatchupCard";
import { UsagePanel } from "@/components/pro/UsagePanel";
import { TrendsPanel } from "@/components/pro/TrendsPanel";
import { SituationSplits } from "@/components/pro/SituationSplits";
import { InjuryBadge } from "@/components/pro/InjuryBadge";
import { DataHonesty } from "@/components/pro/DataHonesty";
import {
  usePlayer,
  usePlayerCareer,
  usePlayerFantasy,
  usePlayerPerformances,
  usePlayerSplits,
} from "@/lib/hooks/usePlayer";
import { usePlayerPro } from "@/lib/hooks/usePro";
import { useGames } from "@/lib/hooks/useGames";
import { cn } from "@/lib/utils";
import { teamCssColor, teamCssColorAlpha } from "@/lib/utils/teamColors";
import type { RankedMetric } from "@/lib/types";

type Tab = "games" | "edge" | "splits" | "fantasy" | "career";

const TABS: { value: Tab; label: string }[] = [
  { value: "games", label: "Games" },
  { value: "edge", label: "Edge" },
  { value: "splits", label: "Splits" },
  { value: "fantasy", label: "Fantasy" },
  { value: "career", label: "Career" },
];

function formatFpts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Last-N FPTS chips — named form, not an unlabeled sparkline. */
function RecentFptsChips({
  values,
  className,
}: {
  values: number[];
  className?: string;
}) {
  if (!values.length) return null;

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      aria-label="Last five fantasy point totals"
    >
      <span className="mr-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Last {values.length} FPTS
      </span>
      {values.map((v, i) => (
        <span
          key={`${v}-${i}`}
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
            i === 0
              ? "bg-white/15 text-foreground"
              : "bg-white/5 text-muted-foreground"
          )}
        >
          {formatFpts(v)}
        </span>
      ))}
    </div>
  );
}

export default function PlayerPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : null;
  const [tab, setTab] = useState<Tab>("games");
  const [compareOpen, setCompareOpen] = useState(false);
  const [propOpen, setPropOpen] = useState(false);

  const { data: player, isLoading, isError } = usePlayer(id);
  const { data: performances = [], isLoading: perfsLoading } =
    usePlayerPerformances(id);
  const { data: splitsData } = usePlayerSplits(id);
  const { data: fantasy } = usePlayerFantasy(id);
  const { data: career = [] } = usePlayerCareer(id);
  const { data: pro } = usePlayerPro(id);
  const { data: upcomingData } = useGames(
    "all",
    "upcoming",
    "all",
    player?.teamId
  );
  const { data: todayData } = useGames("all", "today", "all", player?.teamId);

  const teamGames = useMemo(() => {
    const today = todayData?.games ?? [];
    const upcoming = upcomingData?.games ?? [];
    return [...today, ...upcoming];
  }, [todayData, upcomingData]);

  const lastFpts = useMemo(
    () =>
      performances
        .slice(0, 5)
        .map((p) => p.fantasyPoints)
        .filter((n): n is number => typeof n === "number"),
    [performances]
  );

  /**
   * Season story above the fold: ranked counting stats + FPTS/G.
   * GP lives in the hero meta so the strip stays a pure production line.
   */
  const seasonMetrics = useMemo((): RankedMetric[] => {
    if (!player) return [];
    const metrics = [...player.seasonStats.metrics];
    if (fantasy) {
      metrics.push({
        label: "FPTS/G",
        value: String(fantasy.avgPoints),
      });
    }
    if (pro?.advanced?.length) {
      metrics.push(...pro.advanced.slice(0, 3));
    }
    return metrics;
  }, [player, fantasy, pro]);

  const fallbackGameId = performances.find((p) => p.gameId)?.gameId;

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
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPropOpen(true)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              <span className="max-[380px]:sr-only">Add prop</span>
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/5 px-3 text-sm font-medium hover:bg-white/10"
              aria-label="Compare players"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : isError || !player ? (
        <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
          <p className="text-sm font-medium">Player not found</p>
        </div>
      ) : (
        <>
          {/*
            Team-tinted hero — same identity language as the team page so a
            Chiefs QB reads red before you parse the name.
          */}
          <header
            className="flex items-start gap-4 rounded-2xl p-4"
            style={{
              background: `linear-gradient(135deg, ${teamCssColorAlpha(
                0.22,
                player.teamColor,
                player.teamAlternateColor
              )}, transparent 70%)`,
              borderLeft: `3px solid ${teamCssColor(
                player.teamColor,
                player.teamAlternateColor
              )}`,
            }}
          >
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/30 text-lg font-bold">
              {player.headshot ? (
                <Image
                  src={player.headshot}
                  alt=""
                  width={64}
                  height={64}
                  className="h-16 w-16 object-cover"
                  unoptimized
                />
              ) : player.jersey ? (
                <span className="text-2xl font-black tabular-nums opacity-90">
                  {player.jersey}
                </span>
              ) : (
                player.shortName
                  .split(" ")
                  .map((s) => s[0])
                  .join("")
                  .slice(0, 2)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold tracking-tight">
                {player.name}
              </h1>
              <Link
                href={`/teams/${player.teamId}`}
                className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground hover:text-foreground"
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
                <span className="text-white/30">·</span>
                <span>{player.seasonStats.gamesPlayed} GP</span>
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {pro?.injury && (
                  <InjuryBadge
                    status={pro.injury.status}
                    detail={pro.injury.detail}
                  />
                )}
              </div>
              <RecentFptsChips values={lastFpts} className="mt-3" />
            </div>
          </header>

          {pro?.matchup && <NextMatchupCard matchup={pro.matchup} />}

          <StatStrip
            metrics={seasonMetrics}
            position={player.position}
            variant="rank"
          />

          {/* Edge stack always above the fold on desktop; tabbed on mobile. */}
          <div className="xl:hidden">
            <DashboardTabs tabs={TABS} value={tab} onChange={setTab} />
          </div>

          {/* Usage / trends / situation — full width on desktop, Edge tab on mobile */}
          <AdaptiveSection id="edge" activeId={tab} title="Edge intel">
            <div className="grid gap-3 lg:grid-cols-3">
              {pro?.usage && <UsagePanel usage={pro.usage} />}
              {pro?.trends && <TrendsPanel trends={pro.trends} />}
              {pro?.situationSplits && (
                <SituationSplits splits={pro.situationSplits} />
              )}
            </div>
          </AdaptiveSection>

          <div className="space-y-4 xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start xl:gap-6 xl:space-y-0">
            <AdaptiveSection id="games" activeId={tab} title="Game log">
              <PerformanceList
                items={performances}
                compact
                emptyLabel={
                  perfsLoading ? "Loading…" : "No performances yet."
                }
              />
            </AdaptiveSection>

            <div className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto xl:pr-1">
              <AdaptiveSection id="fantasy" activeId={tab} title="Fantasy">
                {fantasy ? (
                  <FantasySeries summary={fantasy} />
                ) : (
                  <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                    Fantasy data unavailable.
                  </div>
                )}
              </AdaptiveSection>

              <AdaptiveSection id="splits" activeId={tab} title="Splits">
                <SplitsTable splits={splitsData?.splits ?? []} />
              </AdaptiveSection>

              <AdaptiveSection id="career" activeId={tab} title="Career">
                <CareerTable
                  seasons={career}
                  position={player.position}
                />
              </AdaptiveSection>
            </div>
          </div>

          {pro?.provenance && (
            <DataHonesty provenance={pro.provenance} className="pb-2" />
          )}

          <CompareSheet
            open={compareOpen}
            onOpenChange={setCompareOpen}
            kind="player"
            leftId={player.id}
            leftName={player.shortName}
            league={player.league}
          />

          <PlayerPropSheet
            player={player}
            games={teamGames}
            fallbackGameId={fallbackGameId}
            open={propOpen}
            onOpenChange={setPropOpen}
          />
        </>
      )}
    </AppShell>
  );
}
