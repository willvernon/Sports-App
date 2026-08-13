"use client";

import Image from "next/image";
import Link from "next/link";
import type { FantasyPlayer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getProviderMode } from "@/lib/data";

interface FantasyBinProps {
  players: FantasyPlayer[];
  isLoading?: boolean;
}

function statusLabel(player: FantasyPlayer): string {
  if (player.gameStatus === "live") {
    return player.gameClock || "LIVE";
  }
  if (player.gameStatus === "final") return "Final";
  const vs = player.isHome
    ? `vs ${player.opponentAbbreviation}`
    : `@ ${player.opponentAbbreviation}`;
  return vs;
}

export function FantasyBin({ players, isLoading }: FantasyBinProps) {
  if (isLoading) {
    return (
      <div className="flex gap-3 overflow-hidden px-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-[88px] w-[100px] shrink-0 animate-pulse rounded-2xl bg-white/5"
          />
        ))}
      </div>
    );
  }

  if (!players.length) return null;

  return (
    <section aria-label="Fantasy roster" className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground">
          Fantasy
        </h2>
        <span className="text-xs text-muted-foreground">
          {getProviderMode() === "mock" ? "Sample · " : ""}
          {players.length} players
        </span>
      </div>
      <div className="hide-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 pt-1">
        {players.map((player) => {
          const live = player.gameStatus === "live";
          return (
            <Link
              key={player.id}
              href={`/players/${player.id}`}
              className={cn(
                "flex w-[108px] shrink-0 flex-col rounded-2xl bg-white/[0.06] p-3 transition-colors active:bg-white/10",
                live && "ring-1 ring-primary/40"
              )}
            >
              <div className="mb-2 flex items-center gap-2">
                {player.teamLogo ? (
                  <Image
                    src={player.teamLogo}
                    alt=""
                    width={20}
                    height={20}
                    className="h-5 w-5 object-contain"
                    unoptimized
                  />
                ) : (
                  <div className="h-5 w-5 rounded-full bg-white/10" />
                )}
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {player.position}
                </span>
              </div>
              <div className="truncate text-xs font-semibold">
                {player.shortName}
              </div>
              <div
                className={cn(
                  "mt-1 text-lg font-bold tabular-nums tracking-tight",
                  live && "text-primary"
                )}
              >
                {player.fantasyPoints.toFixed(1)}
              </div>
              <div
                className={cn(
                  "mt-0.5 truncate text-[10px]",
                  live ? "font-medium text-primary" : "text-muted-foreground"
                )}
              >
                {statusLabel(player)}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
