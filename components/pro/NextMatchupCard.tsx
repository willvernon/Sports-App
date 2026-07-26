"use client";

import Image from "next/image";
import type { NextMatchup } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { metricToneStyles } from "@/lib/utils/metricTone";

export function NextMatchupCard({
  matchup,
  className,
}: {
  matchup: NextMatchup;
  className?: string;
}) {
  // Tough defense (rank 1) is bad for the offensive player → amber-ish.
  const toughness =
    matchup.defensePool > 1
      ? ((matchup.defensePool - matchup.defenseRank) /
          (matchup.defensePool - 1)) *
        100
      : 50;
  const tone = metricToneStyles(100 - toughness);
  const title = matchup.context === "last" ? "Last opponent" : "Next matchup";
  const vs = matchup.homeAway === "home" ? "vs" : "@";

  return (
    <section
      aria-label={title}
      className={cn("rounded-2xl bg-white/[0.04] p-3.5", className)}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        {matchup.status === "live" && (
          <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-red-400">
            Live
          </span>
        )}
        {matchup.status === "final" && matchup.context === "last" && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
            Final
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {matchup.opponentLogo ? (
          <Image
            src={matchup.opponentLogo}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 object-contain"
            unoptimized
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
            {matchup.opponentAbbr.slice(0, 3)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-base font-bold tracking-tight">
            {vs} {matchup.opponentAbbr}
          </div>
          {matchup.scheduledDate && (
            <div className="text-xs text-muted-foreground">
              {formatDateTime(matchup.scheduledDate)}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {matchup.defenseLabel}
          </div>
          <div
            className="text-lg font-bold tabular-nums leading-none"
            style={tone.color ? { color: tone.color } : undefined}
          >
            #{matchup.defenseRank}
            <span className="text-xs font-medium text-muted-foreground">
              /{matchup.defensePool}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-black/30 px-2.5 py-2">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {matchup.defenseMetric}
          </div>
          <div className="text-sm font-bold tabular-nums">
            {matchup.defenseMetricValue}
          </div>
        </div>
        {typeof matchup.impliedTeamTotal === "number" && (
          <div className="rounded-xl bg-black/30 px-2.5 py-2">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Impl. team total
            </div>
            <div className="text-sm font-bold tabular-nums">
              {matchup.impliedTeamTotal}
            </div>
          </div>
        )}
        {typeof matchup.gameTotal === "number" && (
          <div className="rounded-xl bg-black/30 px-2.5 py-2">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {matchup.context === "last" ? "Closing total" : "Game total"}
            </div>
            <div className="text-sm font-bold tabular-nums">
              {matchup.gameTotal}
              {typeof matchup.spread === "number" && (
                <span className="ml-1 text-xs font-medium text-muted-foreground">
                  · {matchup.spread > 0 ? "+" : ""}
                  {matchup.spread}
                </span>
              )}
            </div>
          </div>
        )}
        {typeof matchup.paceRank === "number" && (
          <div className="rounded-xl bg-black/30 px-2.5 py-2 sm:col-span-1">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Pace rank
            </div>
            <div className="text-sm font-bold tabular-nums">
              #{matchup.paceRank}
            </div>
          </div>
        )}
      </div>

      {matchup.weather && !matchup.weather.is_indoor && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          {matchup.weather.temperature_f}° · {matchup.weather.condition}
          {matchup.weather.wind_mph
            ? ` · Wind ${matchup.weather.wind_mph} mph`
            : ""}
        </p>
      )}
      {matchup.weather?.is_indoor && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Indoor · weather N/A
        </p>
      )}

      <p className="mt-2 text-[10px] text-muted-foreground/80">
        {matchup.sampleNote}
      </p>
    </section>
  );
}
