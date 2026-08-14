"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCompareMetrics } from "@/lib/hooks/useTeam";
import { usePlayerSearch } from "@/lib/hooks/usePlayer";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { getProvider } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { League, RankedMetric } from "@/lib/types";

interface CompareSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "player" | "team";
  leftId: string;
  leftName: string;
  league?: League;
}

export function CompareSheet({
  open,
  onOpenChange,
  kind,
  leftId,
  leftName,
  league,
}: CompareSheetProps) {
  const [rightId, setRightId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    if (!open) {
      setRightId(null);
      setQuery("");
    }
  }, [open]);

  const { data: search } = usePlayerSearch(
    kind === "player" ? debouncedQuery : "",
    "players"
  );
  const { data: leagueTeams = [] } = useQuery({
    queryKey: ["teams", league ?? "all"],
    queryFn: () => getProvider().getTeams(league),
    enabled: open && kind === "team",
    staleTime: 60 * 60 * 1000,
  });
  const { data: leftMetrics = [] } = useCompareMetrics(
    open ? kind : null,
    open ? leftId : null
  );
  const { data: rightMetrics = [] } = useCompareMetrics(
    open && rightId ? kind : null,
    rightId
  );

  const playerOptions = useMemo(() => {
    return (search?.players ?? [])
      .filter((p) => p.id !== leftId && (!league || p.league === league))
      .slice(0, 40);
  }, [search, leftId, league]);

  const teamOptions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return leagueTeams
      .filter((t) => t.id !== leftId && (!league || t.league === league))
      .filter((t) => {
        if (!needle) return true;
        return (
          t.display_name.toLowerCase().includes(needle) ||
          t.abbreviation.toLowerCase().includes(needle)
        );
      })
      .slice(0, 40);
  }, [leagueTeams, leftId, league, query]);

  const rightLabel =
    kind === "player"
      ? playerOptions.find((p) => p.id === rightId)?.name ?? "Select"
      : teamOptions.find((t) => t.id === rightId)?.display_name ?? "Select";

  const rows = useMemo(() => {
    const labels = new Set<string>();
    leftMetrics.forEach((m) => labels.add(m.label));
    rightMetrics.forEach((m) => labels.add(m.label));
    return Array.from(labels).map((label) => ({
      label,
      left: leftMetrics.find((m) => m.label === label),
      right: rightMetrics.find((m) => m.label === label),
    }));
  }, [leftMetrics, rightMetrics]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-md overflow-hidden p-0">
        <DialogHeader className="border-b border-white/10 px-4 py-3">
          <DialogTitle>Compare</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 px-4 pt-3">
          <div className="grid grid-cols-2 gap-2 text-center text-sm font-semibold">
            <div className="rounded-xl bg-white/10 px-2 py-2">{leftName}</div>
            <div className="rounded-xl bg-white/5 px-2 py-2 text-muted-foreground">
              {rightLabel}
            </div>
          </div>

          <label className="block text-xs text-muted-foreground">
            {kind === "player" ? "Search a player" : "Filter teams"}
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                kind === "player" ? "e.g. Mahomes" : "e.g. Bills"
              }
              className="mt-1 min-h-[44px]"
            />
          </label>

          <label className="block text-xs text-muted-foreground">
            Compare with
            <select
              className="mt-1 min-h-[44px] w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-foreground outline-none"
              value={rightId ?? ""}
              onChange={(e) => setRightId(e.target.value || null)}
            >
              <option value="">Select {kind}…</option>
              {kind === "player"
                ? playerOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.teamAbbr})
                    </option>
                  ))
                : teamOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.display_name} ({t.abbreviation})
                    </option>
                  ))}
            </select>
          </label>
        </div>

        <div className="max-h-[45vh] overflow-y-auto px-4 py-3">
          {kind === "player" && query.trim().length > 0 && query.trim().length < 2 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Type at least two characters.
            </p>
          ) : !rightId ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Pick someone to compare.
            </p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No overlapping season stats for this pair yet.
            </p>
          ) : (
            <div className="space-y-2">
              {rows.map((row) => (
                <CompareRow key={row.label} row={row} />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CompareRow({
  row,
}: {
  row: {
    label: string;
    left?: RankedMetric;
    right?: RankedMetric;
  };
}) {
  const leftVal = row.left?.value ?? "—";
  const rightVal = row.right?.value ?? "—";
  const leftN = parseFloat(String(leftVal).replace(/,/g, ""));
  const rightN = parseFloat(String(rightVal).replace(/,/g, ""));
  const bothNum = !Number.isNaN(leftN) && !Number.isNaN(rightN);

  const leftPct = row.left?.percentile;
  const rightPct = row.right?.percentile;
  const leftWins =
    typeof leftPct === "number" && typeof rightPct === "number"
      ? leftPct > rightPct
      : bothNum && leftN > rightN;
  const rightWins =
    typeof leftPct === "number" && typeof rightPct === "number"
      ? rightPct > leftPct
      : bothNum && rightN > leftN;

  return (
    <div className="rounded-xl bg-white/[0.04] px-3 py-2.5">
      <div className="grid grid-cols-3 items-center gap-2">
        <div
          className={cn(
            "text-sm font-semibold tabular-nums",
            leftWins && "text-[hsl(var(--above))]"
          )}
        >
          {leftVal}
          {typeof row.left?.rank === "number" && (
            <span className="ml-1 text-[10px] font-medium text-muted-foreground">
              #{row.left.rank}
            </span>
          )}
        </div>
        <div className="text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {row.label}
        </div>
        <div
          className={cn(
            "text-right text-sm font-semibold tabular-nums",
            rightWins && "text-[hsl(var(--above))]"
          )}
        >
          {typeof row.right?.rank === "number" && (
            <span className="mr-1 text-[10px] font-medium text-muted-foreground">
              #{row.right.rank}
            </span>
          )}
          {rightVal}
        </div>
      </div>
      {(typeof leftPct === "number" || typeof rightPct === "number") && (
        <div className="mt-1.5 flex h-1 gap-1 overflow-hidden rounded-full">
          <div
            className="h-full rounded-l-full bg-[hsl(var(--above)/0.7)]"
            style={{ width: `${Math.max(4, leftPct ?? 0)}%` }}
          />
          <div className="h-full flex-1 bg-white/10" />
          <div
            className="h-full rounded-r-full bg-[hsl(var(--above)/0.7)]"
            style={{ width: `${Math.max(4, rightPct ?? 0)}%` }}
          />
        </div>
      )}
    </div>
  );
}
