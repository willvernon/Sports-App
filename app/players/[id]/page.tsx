"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ArrowLeftRight } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardTabs } from "@/components/stats/DashboardTabs";
import { StatStrip } from "@/components/stats/StatStrip";
import { FormSparkline } from "@/components/stats/FormSparkline";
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

type Tab = "overview" | "games" | "splits" | "fantasy" | "career";

const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "games", label: "Games" },
  { value: "splits", label: "Splits" },
  { value: "fantasy", label: "Fantasy" },
  { value: "career", label: "Career" },
];

export default function PlayerPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : null;
  const [tab, setTab] = useState<Tab>("overview");
  const [compareOpen, setCompareOpen] = useState(false);

  const { data: player, isLoading, isError } = usePlayer(id);
  const { data: performances = [], isLoading: perfsLoading } =
    usePlayerPerformances(id);
  const { data: splitsData } = usePlayerSplits(id);
  const { data: fantasy } = usePlayerFantasy(id);
  const { data: career = [] } = usePlayerCareer(id);

  const formValues = useMemo(
    () =>
      performances
        .slice(0, 10)
        .map((p) => p.fantasyPoints ?? 0)
        .reverse(),
    [performances]
  );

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
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main className="container max-w-2xl space-y-4 px-4 py-4 md:px-6 md:py-6">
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

            <DashboardTabs tabs={TABS} value={tab} onChange={setTab} />

            {tab === "overview" && (
              <div className="space-y-4">
                <StatStrip metrics={overviewMetrics} />
                <FormSparkline
                  values={formValues}
                  ariaLabel="Recent fantasy form"
                />
                <section className="space-y-2">
                  <h2 className="px-1 text-sm font-semibold text-muted-foreground">
                    Latest
                  </h2>
                  <PerformanceList items={performances.slice(0, 3)} />
                </section>
              </div>
            )}

            {tab === "games" && (
              <PerformanceList
                items={performances}
                emptyLabel={
                  perfsLoading ? "Loading…" : "No performances yet."
                }
              />
            )}

            {tab === "splits" && (
              <SplitsTable splits={splitsData?.splits ?? []} />
            )}

            {tab === "fantasy" &&
              (fantasy ? (
                <FantasySeries summary={fantasy} />
              ) : (
                <div className="rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground">
                  Fantasy data unavailable.
                </div>
              ))}

            {tab === "career" && (
              <div className="space-y-2">
                {career.map((row) => (
                  <div
                    key={row.season.id}
                    className="rounded-2xl bg-white/[0.05] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold">{row.season.label}</div>
                      <div className="text-xs text-muted-foreground">
                        {row.teamAbbr} · {row.gamesPlayed} GP
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {row.metrics.map((m) => (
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
                ))}
              </div>
            )}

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
      </main>

      <BottomNav />
    </div>
  );
}
