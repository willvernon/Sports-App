"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Input } from "@/components/ui/input";
import { TeamLogo } from "@/components/scores/TeamLogo";
import { usePlayerSearch } from "@/lib/hooks/usePlayer";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/utils";
import type { SearchType } from "@/lib/types";

type Tab = Exclude<SearchType, "all">;

const TABS: Tab[] = ["players", "teams", "games"];

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("players");
  const debouncedQ = useDebouncedValue(q, 300);
  const { data, isFetching, isError, refetch } = usePlayerSearch(
    debouncedQ,
    tab
  );

  const players = data?.players ?? [];
  const teams = data?.teams ?? [];
  const games = data?.games ?? [];
  const searching = isFetching && q.trim().length >= 2;

  const emptyHint = useMemo(() => {
    if (q.trim().length > 0 && q.trim().length < 2) {
      return "Type at least two characters.";
    }
    if (q.trim()) return "No matches.";
    if (tab === "players") return "Search for a player (e.g. Mahomes).";
    if (tab === "teams") return "Search for a team (e.g. Chiefs).";
    return "Search for a matchup (e.g. Chiefs or TCU).";
  }, [q, tab]);

  return (
    <AppShell width="reading" className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Search</h1>

      <div className="relative">
        <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Players, teams, or games"
          className="min-h-[44px] pl-9"
          autoFocus
        />
      </div>

      <div className="flex gap-1 rounded-full bg-white/5 p-1">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "min-h-[44px] flex-1 rounded-full px-3 text-sm font-medium capitalize transition-colors",
              tab === t
                ? "bg-white/15 text-foreground"
                : "text-muted-foreground"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {isError ? (
        <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
          <p className="text-sm font-medium">Search failed</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            The lookup feed is unavailable right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 min-h-[44px] rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-1">
          {tab === "players" &&
            (players.length === 0 ? (
              <p className="px-1 py-8 text-center text-sm text-muted-foreground">
                {searching ? "Searching…" : emptyHint}
              </p>
            ) : (
              players.map((p) => (
                <Link
                  key={p.id}
                  href={`/players/${encodeURIComponent(p.id)}`}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5 active:bg-white/8"
                >
                  {p.headshot ? (
                    <Image
                      src={p.headshot}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-full object-cover bg-white/10"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">
                      {p.shortName
                        .split(" ")
                        .map((s) => s[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {p.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {[p.position, p.teamAbbr, p.league]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                </Link>
              ))
            ))}

          {tab === "teams" &&
            (teams.length === 0 ? (
              <p className="px-1 py-8 text-center text-sm text-muted-foreground">
                {searching ? "Searching…" : emptyHint}
              </p>
            ) : (
              teams.map((t) => (
                <Link
                  key={t.id}
                  href={`/teams/${encodeURIComponent(t.id)}`}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5 active:bg-white/8"
                >
                  <TeamLogo team={t} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {t.display_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t.abbreviation} · {t.league}
                    </div>
                  </div>
                </Link>
              ))
            ))}

          {tab === "games" &&
            (games.length === 0 ? (
              <p className="px-1 py-8 text-center text-sm text-muted-foreground">
                {searching ? "Searching…" : emptyHint}
              </p>
            ) : (
              games.map((g) => (
                <Link
                  key={g.id}
                  href={`/games/${encodeURIComponent(g.id)}`}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5 active:bg-white/8"
                >
                  <div className="flex -space-x-2">
                    <TeamLogo team={g.away_team} size={32} />
                    <TeamLogo team={g.home_team} size={32} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {g.away_team?.abbreviation ?? "AWAY"} @{" "}
                      {g.home_team?.abbreviation ?? "HOME"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {g.league} · {formatTime(g.scheduled_date)} · {g.status}
                    </div>
                  </div>
                </Link>
              ))
            ))}
        </div>
      )}
    </AppShell>
  );
}
