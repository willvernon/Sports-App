import { formatAmerican, formatSpread, formatTotal } from "@/lib/format";
import type { MatchEvent, OddsLine } from "@/lib/types";

import { SimulatedTag } from "./ui";

/**
 * Betting lines in the shape people actually read them: a row per side, columns
 * for spread / total / moneyline. Compact enough to sit inside a feed card.
 */
export function OddsStrip({
  odds,
  event,
  compact = false,
}: {
  odds?: OddsLine;
  event: MatchEvent;
  compact?: boolean;
}) {
  if (!odds) {
    return (
      <p className="px-3.5 py-3 text-[12px] text-[var(--color-faint)]">No lines available</p>
    );
  }

  const away = event.competitors.find((c) => c.homeAway === "away");
  const home = event.competitors.find((c) => c.homeAway === "home");
  if (!away || !home) return null;

  const hasSpread = odds.spread?.homeLine !== undefined;
  const columns = hasSpread ? ["Spread", "Total", "ML"] : ["Total", "ML"];

  const rows = [
    {
      label: away.team.abbreviation,
      spread: odds.spread?.awayLine,
      spreadPrice: odds.spread?.awayPrice,
      totalLabel: odds.total?.points !== undefined ? `O ${formatTotal(odds.total.points)}` : "—",
      totalPrice: odds.total?.overPrice,
      moneyline: odds.moneyline?.away,
    },
    {
      label: home.team.abbreviation,
      spread: odds.spread?.homeLine,
      spreadPrice: odds.spread?.homePrice,
      totalLabel: odds.total?.points !== undefined ? `U ${formatTotal(odds.total.points)}` : "—",
      totalPrice: odds.total?.underPrice,
      moneyline: odds.moneyline?.home,
    },
  ];

  return (
    <div className={compact ? "" : "px-1"}>
      <div className="flex items-center justify-between px-3.5 pb-1.5 pt-2.5">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--color-faint)]">
          {odds.simulated ? <SimulatedTag /> : null}
          {odds.bookLabel}
        </span>
        <div
          className="grid gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]"
          style={{ gridTemplateColumns: `repeat(${columns.length}, 62px)` }}
        >
          {columns.map((column) => (
            <span key={column} className="text-center">
              {column}
            </span>
          ))}
        </div>
      </div>

      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between px-3.5 py-1.5"
        >
          <span className="text-[13px] font-bold text-[var(--color-text)] tabular">
            {row.label}
          </span>

          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${columns.length}, 62px)` }}
          >
            {hasSpread ? (
              <OddsCell primary={formatSpread(row.spread)} secondary={formatAmerican(row.spreadPrice)} />
            ) : null}
            <OddsCell primary={row.totalLabel} secondary={formatAmerican(row.totalPrice)} />
            <OddsCell primary={formatAmerican(row.moneyline)} />
          </div>
        </div>
      ))}

      {odds.moneyline?.draw !== undefined ? (
        <div className="flex items-center justify-between px-3.5 py-1.5">
          <span className="text-[13px] font-semibold text-[var(--color-muted)]">Draw</span>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns.length}, 62px)` }}>
            {columns.slice(0, -1).map((column) => (
              <span key={column} />
            ))}
            <OddsCell primary={formatAmerican(odds.moneyline.draw)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function OddsCell({ primary, secondary }: { primary: string; secondary?: string }) {
  return (
    <span className="flex flex-col items-center justify-center rounded-lg bg-[var(--color-surface-2)] py-1.5 leading-none">
      <span className="text-[12.5px] font-bold text-[var(--color-text)] tabular">{primary}</span>
      {secondary ? (
        <span className="mt-0.5 text-[10px] text-[var(--color-faint)] tabular">{secondary}</span>
      ) : null}
    </span>
  );
}

/**
 * One-line version for dense contexts — the collapsed feed card uses this.
 *
 * Always names the side the spread belongs to. A bare "+4" is ambiguous at a
 * glance, which defeats the point of putting it on the card face; "KC -4" is
 * not.
 */
export function OddsInline({ odds, event }: { odds?: OddsLine; event: MatchEvent }) {
  if (!odds) return null;

  const parts: string[] = [];

  const homeLine = odds.spread?.homeLine;
  if (homeLine !== undefined) {
    const home = event.competitors.find((c) => c.homeAway === "home")?.team;
    const away = event.competitors.find((c) => c.homeAway === "away")?.team;
    // Quote the favourite — that's the side people read a spread from.
    const favorite = homeLine <= 0 ? home : away;
    const line = homeLine <= 0 ? homeLine : -homeLine;
    if (favorite) parts.push(`${favorite.abbreviation} ${formatSpread(line)}`);
    else parts.push(formatSpread(homeLine));
  }

  if (odds.total?.points !== undefined) parts.push(`O/U ${formatTotal(odds.total.points)}`);

  if (!parts.length) return null;

  return (
    <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-faint)] tabular">
      {parts.join(" · ")}
      {odds.simulated ? <SimulatedTag /> : null}
    </span>
  );
}
