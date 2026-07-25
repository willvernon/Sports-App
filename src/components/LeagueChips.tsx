"use client";

import { LEAGUES } from "@/lib/leagues";
import type { LeagueId } from "@/lib/types";

/**
 * The "All" control.
 *
 * "All" is the default and always first — it's the one-tap way back to every
 * league you follow. The rest filter the already-loaded slate on the client, so
 * switching between leagues is instant with no network round trip.
 */
export function LeagueChips({
  leagues,
  selected,
  onSelect,
  counts,
}: {
  leagues: LeagueId[];
  /** null means "All". */
  selected: LeagueId | null;
  onSelect: (league: LeagueId | null) => void;
  counts?: Record<string, number>;
}) {
  const total = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : undefined;

  return (
    <div className="rail flex gap-1.5 px-4 py-2">
      <Chip
        label="All"
        count={total}
        active={selected === null}
        accent="var(--color-text)"
        onClick={() => onSelect(null)}
      />

      {leagues.map((id) => {
        const league = LEAGUES[id];
        return (
          <Chip
            key={id}
            label={league.label}
            count={counts?.[id]}
            active={selected === id}
            accent={league.accent}
            onClick={() => onSelect(id)}
          />
        );
      })}
    </div>
  );
}

function Chip({
  label,
  count,
  active,
  accent,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
        active
          ? "bg-[var(--color-text)] text-[var(--color-ink)]"
          : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
      }`}
      style={active && accent !== "var(--color-text)" ? { background: accent, color: "#fff" } : undefined}
    >
      {label}
      {count !== undefined && count > 0 ? (
        <span className={`text-[11px] tabular ${active ? "opacity-75" : "opacity-60"}`}>{count}</span>
      ) : null}
    </button>
  );
}
