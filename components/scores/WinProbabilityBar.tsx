import type { BettingConsensus, Team } from "@/lib/types";
import { teamCssColor } from "@/lib/utils/teamColors";
import { cn } from "@/lib/utils";

/**
 * Where the market sits, as a single split bar.
 *
 * Tinted with the two teams' own colours rather than green/red — this is
 * information, not a wager prompt, and red/green would read as profit-and-loss
 * and push the whole card toward looking like a sportsbook.
 *
 * When the numbers come from a real consensus feed the label says so and the
 * bar shows handle share; until then it's no-vig win probability from the
 * moneyline, labelled honestly as such.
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

  const homeColor = teamCssColor(homeTeam?.color, homeTeam?.alternate_color);
  const awayColor = teamCssColor(awayTeam?.color, awayTeam?.alternate_color);

  const isConsensus = consensus.source === "consensus";
  const label = isConsensus
    ? consensus.home_money_percentage !== undefined
      ? "Handle"
      : "Tickets"
    : "Win prob";

  const description = isConsensus
    ? `${label}: ${awayTeam?.abbreviation ?? "Away"} ${Math.round(away)}%, ${homeTeam?.abbreviation ?? "Home"} ${Math.round(home)}%`
    : `Implied win probability, vig removed: ${awayTeam?.abbreviation ?? "Away"} ${Math.round(away)}%, ${homeTeam?.abbreviation ?? "Home"} ${Math.round(home)}%`;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-[11px] tabular-nums">
        <span className="font-semibold text-foreground/80">
          {Math.round(away)}%
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="font-semibold text-foreground/80">
          {Math.round(home)}%
        </span>
      </div>

      <div
        className="flex h-1 overflow-hidden rounded-full bg-white/10"
        role="img"
        aria-label={description}
      >
        <div style={{ width: `${away}%`, background: awayColor }} />
        <div style={{ width: `${home}%`, background: homeColor }} />
      </div>
    </div>
  );
}
