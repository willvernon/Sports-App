"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Input } from "@/components/ui/input";
import { usePlayerSearch } from "@/lib/hooks/usePlayer";
import { cn } from "@/lib/utils";
import type { SearchType } from "@/lib/types";

type Tab = Exclude<SearchType, "all">;

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("players");
  const { data, isFetching } = usePlayerSearch(q, tab);

  const players = data?.players ?? [];
  const teams = data?.teams ?? [];

  const emptyHint = useMemo(() => {
    if (q.trim()) return "No matches.";
    return tab === "players"
      ? "Browse players or type a name."
      : "Browse teams or type a name.";
  }, [q, tab]);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main className="container max-w-2xl space-y-4 px-4 py-4 md:px-6 md:py-6">
        <h1 className="text-2xl font-bold tracking-tight">Search</h1>

        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Teams or players"
            className="min-h-[44px] pl-9"
            autoFocus
          />
        </div>

        <div className="flex gap-1 rounded-full bg-white/5 p-1">
          {(["players", "teams"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "min-h-[36px] flex-1 rounded-full px-3 text-sm font-medium capitalize transition-colors",
                tab === t
                  ? "bg-white/15 text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          {tab === "players" &&
            (players.length === 0 ? (
              <p className="px-1 py-8 text-center text-sm text-muted-foreground">
                {isFetching ? "Searching…" : emptyHint}
              </p>
            ) : (
              players.map((p) => (
                <Link
                  key={p.id}
                  href={`/players/${p.id}`}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5 active:bg-white/8"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">
                    {p.shortName
                      .split(" ")
                      .map((s) => s[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.position} · {p.teamAbbr} · {p.league}
                    </div>
                  </div>
                  {p.teamLogo && (
                    <Image
                      src={p.teamLogo}
                      alt=""
                      width={24}
                      height={24}
                      className="h-6 w-6 object-contain"
                      unoptimized
                    />
                  )}
                </Link>
              ))
            ))}

          {tab === "teams" &&
            (teams.length === 0 ? (
              <p className="px-1 py-8 text-center text-sm text-muted-foreground">
                {isFetching ? "Searching…" : emptyHint}
              </p>
            ) : (
              teams.map((t) => (
                <Link
                  key={t.id}
                  href={`/teams/${t.id}`}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/5 active:bg-white/8"
                >
                  {t.logo_url ? (
                    <Image
                      src={t.logo_url}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 object-contain"
                      unoptimized
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-white/10" />
                  )}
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
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
