import type { BettingConsensus, Team } from "@/lib/types";
import { resolveSplitBarColors } from "@/lib/utils/teamColors";
import { cn } from "@/lib/utils";

/**
 * Where the market sits, as a single split bar.
 *
 * Away left · home right, matching scoreboard convention. Labels carry
 * abbreviations + colour dots so the bar is never "which team is which?"
 * The favorite percent (≥ 50%) is full weight so a 68–32 does not look
 * like a 51–49.
 */
export function WinProbabilityBar({
  consensus,
  homeTeam,
  awayTeam,
  className,
}: {
  consensus: BettingConsensus;
  homeTeam?: Team;
  awayTeam?: Team;
  className?: string;
}) {
  const homePct =
    consensus.home_money_percentage ??
    consensus.home_bet_percentage ??
    consensus.home_win_probability;

  if (typeof homePct !== "number" || !Number.isFinite(homePct)) return null;

  const home = Math.min(100, Math.max(0, homePct));
  const away = 100 - home;

  const { left: awayColor, right: homeColor } = resolveSplitBarColors(
    awayTeam?.color,
    awayTeam?.alternate_color,
    homeTeam?.color,
    homeTeam?.alternate_color
  );

  const isConsensus = consensus.source === "consensus";
  const label = isConsensus
    ? consensus.home_money_percentage !== undefined
      ? "Handle"
      : "Tickets"
    : "Win prob";

  const awayAbbr = awayTeam?.abbreviation ?? "AWAY";
  const homeAbbr = homeTeam?.abbreviation ?? "HOME";

  const description = isConsensus
    ? `${label}: ${awayAbbr} ${Math.round(away)}%, ${homeAbbr} ${Math.round(home)}%`
    : `Implied win probability, vig removed: ${awayAbbr} ${Math.round(away)}%, ${homeAbbr} ${Math.round(home)}%`;

  const showJoin = away >= 1.5 && home >= 1.5;
  const awayFavored = away >= home;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div
        className="flex items-center justify-between gap-2 text-xs tabular-nums"
      >
        <span
          className={cn(
            "flex min-w-0 items-center gap-1.5 font-semibold",
            awayFavored ? "text-foreground" : "text-muted-foreground"
          )}
        >
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/40"
            style={{ background: awayColor }}
          />
          <span className="truncate">{awayAbbr}</span>
          <span
            className={awayFavored ? "text-foreground" : "text-foreground/55"}
          >
            {Math.round(away)}%
          </span>
        </span>

        <span
          className="shrink-0 text-[11px] font-medium uppercase tracking-wider
            text-muted-foreground"
        >
          {label}
        </span>

        <span
          className={cn(
            "flex min-w-0 items-center justify-end gap-1.5 font-semibold",
            awayFavored ? "text-muted-foreground" : "text-foreground"
          )}
        >
          <span
            className={awayFavored ? "text-foreground/55" : "text-foreground"}
          >
            {Math.round(home)}%
          </span>
          <span className="truncate">{homeAbbr}</span>
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/40"
            style={{ background: homeColor }}
          />
        </span>
      </div>

      <div
        className="relative flex h-2 overflow-hidden rounded-full bg-white/10"
        role="img"
        aria-label={description}
      >
        <div
          className="h-full min-w-0"
          style={{ width: `${away}%`, background: awayColor }}
        />
        <div
          className="h-full min-w-0"
          style={{ width: `${home}%`, background: homeColor }}
        />
        {showJoin && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 z-10 w-[2px]
              -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.55)]"
            style={{ left: `${away}%` }}
          />
        )}
      </div>
    </div>
  );
}
