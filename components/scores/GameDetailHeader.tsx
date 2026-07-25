"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Game, GameDetailResponse, Team } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PossessionIndicator } from "@/components/scores/PossessionIndicator";
import { FieldPositionStrip } from "@/components/scores/FieldPositionStrip";
import { SpecialGameBadge } from "@/components/scores/SpecialGameBadge";

function TeamIdentity({
  team,
  teamId,
  align,
  onNavigate,
}: {
  team?: Team | null;
  teamId?: string;
  align: "start" | "end";
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const id = team?.id ?? teamId;
  const name = team?.display_name ?? team?.abbreviation ?? "TBD";

  const content = (
    <>
      {align === "start" && team?.logo_url ? (
        <Image
          src={team.logo_url}
          alt={team.abbreviation}
          width={28}
          height={28}
          className="pointer-events-none h-7 w-7 object-contain"
          unoptimized
        />
      ) : null}
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{name}</div>
        <div className="text-xs text-muted-foreground">
          {team?.abbreviation}
        </div>
      </div>
      {align === "end" && team?.logo_url ? (
        <Image
          src={team.logo_url}
          alt={team.abbreviation}
          width={28}
          height={28}
          className="pointer-events-none h-7 w-7 object-contain"
          unoptimized
        />
      ) : null}
    </>
  );

  if (!id) {
    return <div className="flex items-center gap-2">{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onNavigate?.();
        router.push(`/teams/${id}`);
      }}
      className="flex min-h-[44px] items-center gap-2 rounded-lg outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-primary/50"
      aria-label={`View ${name} team page`}
    >
      {content}
    </button>
  );
}

export function GameDetailHeader({
  game,
  details,
  onNavigateAway,
}: {
  game: Game;
  details?: GameDetailResponse | null;
  /** Close sheet before route change (Dialog + Link often fails) */
  onNavigateAway?: () => void;
}) {
  const header = details?.header;
  const isLive = game.status === "live";
  const isFinal = game.status === "final";

  return (
    <div className="space-y-4">
      {game.special_type && (
        <div className="flex justify-center">
          <SpecialGameBadge
            type={game.special_type}
            league={game.league}
            size="md"
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-4">
        {/* Away */}
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <TeamIdentity
            team={game.away_team}
            teamId={game.away_team_id}
            align="start"
            onNavigate={onNavigateAway}
          />
          <div className="text-4xl font-bold">{game.away_score ?? 0}</div>
        </div>

        {/* Center status */}
        <div className="flex shrink-0 flex-col items-center gap-1">
          {isLive ? (
            <div className="flex items-center gap-2">
              <div className="animate-pulse-live h-2 w-2 rounded-full bg-blue-500" />
              <div className="text-sm font-semibold text-blue-500">
                {header?.clock || game.clock || ""}
              </div>
              <div className="text-sm font-semibold text-muted-foreground">
                {header?.period || game.period || ""}
              </div>
            </div>
          ) : isFinal ? (
            <div className="text-sm font-semibold text-muted-foreground">
              FINAL
            </div>
          ) : (
            <div className="text-sm font-semibold text-muted-foreground">
              {new Date(game.scheduled_date).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </div>
          )}

          {header?.possession && (
            <div
              className={cn(
                "flex items-center gap-2 rounded-full bg-white/5 px-2 py-1",
                isLive ? "opacity-100" : "opacity-70"
              )}
            >
              <span className="text-xs text-muted-foreground">Poss</span>
              <PossessionIndicator league={game.league} size={14} />
              <span className="text-xs font-semibold">
                {header.possession === "away"
                  ? game.away_team?.abbreviation
                  : game.home_team?.abbreviation}
              </span>
            </div>
          )}
        </div>

        {/* Home */}
        <div className="flex min-w-0 flex-1 flex-col items-end gap-2 text-right">
          <TeamIdentity
            team={game.home_team}
            teamId={game.home_team_id}
            align="end"
            onNavigate={onNavigateAway}
          />
          <div className="text-4xl font-bold">{game.home_score ?? 0}</div>
        </div>
      </div>

      {/* Football-only: down & distance + field position strip */}
      {(game.league === "NFL" || game.league === "CFB") &&
        (header?.situation?.downDistanceText ||
          header?.situation?.possessionText ||
          typeof header?.situation?.yardLine === "number") && (
          <FieldPositionStrip
            awayAbbr={game.away_team?.abbreviation || "AWAY"}
            homeAbbr={game.home_team?.abbreviation || "HOME"}
            downDistanceText={header?.situation?.downDistanceText}
            possessionText={header?.situation?.possessionText}
            yardLine={header?.situation?.yardLine}
            possessionTeamSide={header?.situation?.possessionTeamSide}
            awayLogoUrl={game.away_team?.logo_url}
            homeLogoUrl={game.home_team?.logo_url}
          />
        )}
    </div>
  );
}
