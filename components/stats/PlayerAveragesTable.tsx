"use client";

import Link from "next/link";
import type { PlayerAverageGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Roster per-game averages, grouped by position.
 *
 * Grouped rather than one flat table because a quarterback and a receiver share
 * almost no columns — a single table would be mostly dashes. Each group gets
 * only the columns that mean something for it.
 *
 * Numeric cells are tabular and right-aligned so digits line up into columns
 * you can scan vertically; the player name column is sticky so the row never
 * loses its subject when a narrow screen scrolls sideways.
 */
export function PlayerAveragesTable({
  groups,
  isLoading,
  className,
}: {
  groups: PlayerAverageGroup[];
  isLoading?: boolean;
  className?: string;
}) {
  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        {[0, 1].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-white/[0.04]" />
        ))}
      </div>
    );
  }

  if (!groups.length) {
    return (
      <div
        className={cn(
          "rounded-2xl bg-white/[0.04] px-6 py-10 text-center text-sm text-muted-foreground",
          className
        )}
      >
        No player averages available for this roster yet.
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {groups.map((group) => (
        <section key={group.group} aria-label={`${group.group} averages`}>
          <h3 className="mb-1.5 px-1 text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
            {group.group}
          </h3>

          <div className="overflow-x-auto rounded-2xl bg-white/[0.04]">
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr className="border-b border-white/10">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-[#0f0f0f] px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Player
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                    title="Games played"
                  >
                    GP
                  </th>
                  {group.columns.map((column, index) => (
                    <th
                      key={column}
                      scope="col"
                      title={group.columnLabels[index]}
                      className="px-2 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {group.rows.map((row, rowIndex) => (
                  <tr
                    key={row.playerId}
                    className={cn(
                      "border-b border-white/5 last:border-0",
                      // Zebra striping: the single cheapest thing you can do to
                      // stop the eye slipping a row on a wide dense table.
                      rowIndex % 2 === 1 && "bg-white/[0.02]",
                      "transition-colors hover:bg-white/[0.06]"
                    )}
                  >
                    <th
                      scope="row"
                      className={cn(
                        "sticky left-0 z-10 px-3 py-2.5 text-left font-normal",
                        rowIndex % 2 === 1 ? "bg-[#131313]" : "bg-[#0f0f0f]"
                      )}
                    >
                      <Link
                        href={`/players/${row.playerId}`}
                        className="group flex items-center gap-2"
                      >
                        <span className="w-7 shrink-0 text-[10px] font-bold uppercase text-muted-foreground">
                          {row.position}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-foreground group-hover:underline">
                          {row.name}
                        </span>
                      </Link>
                    </th>

                    <td className="px-2 py-2.5 text-right text-[13px] tabular-nums text-muted-foreground">
                      {row.gamesPlayed}
                    </td>

                    {row.values.map((value, index) => (
                      <td
                        key={index}
                        className={cn(
                          "px-2 py-2.5 text-right text-[13px] tabular-nums",
                          // The headline stat for each group is the first
                          // column after the identifier; give it the weight.
                          index === 1
                            ? "font-bold text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <p className="px-1 text-[10.5px] text-muted-foreground">
        Per-game averages across the games each player has appeared in.
      </p>
    </div>
  );
}
