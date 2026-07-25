import Link from "next/link";
import { Suspense } from "react";
import { DaySwitcher } from "@/components/DaySwitcher";
import { FeedClient } from "@/components/FeedClient";
import { SlidersIcon } from "@/components/icons";
import { Skeleton, SourceNotice } from "@/components/ui";
import { getFeed, getFeedNews } from "@/lib/espn";
import { getOddsFor } from "@/lib/odds";
import { readPreferences } from "@/lib/prefs.server";
import type { OddsLine } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ day?: string }>;
}

export default async function AllPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const dayOffset = clampDay(Number(params.day ?? 0));

  return (
    <main>
      <header className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
            All
          </h1>
          <p className="mt-1 truncate text-[12px] text-[var(--color-faint)]">
            Everything you follow
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <DaySwitcher basePath="/" dayOffset={dayOffset} />
          <Link
            href="/me"
            aria-label="Preferences"
            className="rounded-lg p-2 text-[var(--color-muted)] active:bg-[var(--color-surface-2)]"
          >
            <SlidersIcon />
          </Link>
        </div>
      </header>

      <Suspense key={dayOffset} fallback={<FeedSkeleton />}>
        <FeedContent dayOffset={dayOffset} />
      </Suspense>
    </main>
  );
}

async function FeedContent({ dayOffset }: { dayOffset: number }) {
  const prefs = await readPreferences();

  // Games and headlines are independent — fetch them together, and don't let a
  // slow news endpoint hold up the slate.
  const [feed, news] = await Promise.all([
    getFeed(prefs.leagues, dayOffset),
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
        news={news.data.slice(0, 10)}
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
