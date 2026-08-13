import Link from "next/link";
import { Suspense } from "react";
import { DaySwitcher } from "@/components/DaySwitcher";
import { FeedClient } from "@/components/FeedClient";
import { SlidersIcon } from "@/components/icons";
import { Skeleton, SourceNotice } from "@/components/ui";
import { dayOffsetsForWatching, getFeed, getFeedNews, getFeedWindow } from "@/lib/espn";
import { getOddsFor } from "@/lib/odds";
import { readPreferences } from "@/lib/prefs.server";
import type { OddsLine } from "@/lib/types";
import { pruneWatchlist } from "@/lib/watchlist";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ day?: string; view?: string }>;
}

export default async function AllPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const dayOffset = clampDay(Number(params.day ?? 0));
  const view = params.view === "watching" ? "watching" : "all";
  const watchingMode = view === "watching";

  return (
    <main>
      <header className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
            {watchingMode ? "Watching" : "All"}
          </h1>
          <p className="mt-1 truncate text-[12px] text-[var(--color-faint)]">
            {watchingMode
              ? "One-time games you starred — they drop off after tip"
              : "Everything you follow"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!watchingMode ? (
            <DaySwitcher basePath="/" dayOffset={dayOffset} />
          ) : null}
          <Link
            href="/me"
            aria-label="Preferences"
            className="rounded-lg p-2 text-[var(--color-muted)] active:bg-[var(--color-surface-2)]"
          >
            <SlidersIcon />
          </Link>
        </div>
      </header>

      <Suspense key={watchingMode ? "watching" : dayOffset} fallback={<FeedSkeleton />}>
        <FeedContent dayOffset={dayOffset} view={view} />
      </Suspense>
    </main>
  );
}

async function FeedContent({
  dayOffset,
  view,
}: {
  dayOffset: number;
  view: "all" | "watching";
}) {
  const prefs = await readPreferences();
  const watching = pruneWatchlist(prefs.watching);

  // Watching can include a game from a league the user doesn't follow — still
  // fetch that league so the star doesn't point at a missing card.
  const watchLeagues = [
    ...new Set([...prefs.leagues, ...watching.map((entry) => entry.league)]),
  ];

  // Games and headlines are independent — fetch them together, and don't let a
  // slow news endpoint hold up the slate.
  const [feed, news] = await Promise.all([
    view === "watching"
      ? getFeedWindow(watchLeagues, dayOffsetsForWatching(watching))
      : getFeed(prefs.leagues, dayOffset),
    getFeedNews(prefs.leagues).catch(() => ({
      data: [],
      source: "live" as const,
      fetchedAt: new Date().toISOString(),
    })),
  ]);

  const oddsMap = prefs.showOdds ? await getOddsFor(feed.data) : new Map<string, OddsLine>();

  return (
    <>
      <SourceNotice source={feed.source} reason={feed.degradedReason} />
      <FeedClient
        events={feed.data}
        odds={Object.fromEntries(oddsMap)}
        news={view === "watching" ? [] : news.data.slice(0, 10)}
        view={view}
      />
    </>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-2.5 px-4 pt-4">
      <div className="flex gap-1.5 pb-2">
        {["w-14", "w-12", "w-12", "w-14", "w-12"].map((width, index) => (
          <Skeleton key={index} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-[132px] rounded-[var(--radius-card)]" />
      ))}
    </div>
  );
}

/** Keep day travel inside a window the upstream APIs actually serve. */
function clampDay(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(-14, Math.min(14, Math.trunc(value)));
}
