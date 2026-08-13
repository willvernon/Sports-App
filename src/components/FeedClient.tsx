"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { feedSortValue, formatDayLabel } from "@/lib/format";
import type { LeagueId, NewsItem, OddsLine, SportEvent } from "@/lib/types";
import { isMatch } from "@/lib/types";
import { watchKey } from "@/lib/watchlist";
import { GameCard } from "./GameCard";
import { LeagueChips } from "./LeagueChips";
import { FavoritesHint, NewsRail } from "./NewsRail";
import { usePreferences } from "./PreferencesProvider";
import { EmptyState } from "./ui";
import { StarIcon } from "./icons";

/**
 * The All feed.
 *
 * Everything the user follows, merged into one slate and ordered by urgency —
 * live games first, then what's coming, then results. League filtering happens
 * client-side against the already-loaded slate so it's instant.
 *
 * `view=watching` swaps in a cross-day Watching slate (starred games only) and
 * groups by local day. DaySwitcher is hidden by the parent in that mode.
 */
export function FeedClient({
  events,
  odds,
  news,
  view = "all",
}: {
  events: SportEvent[];
  /** Keyed by event id. */
  odds: Record<string, OddsLine>;
  news: NewsItem[];
  view?: "all" | "watching";
}) {
  const { prefs, reconcileWatching } = usePreferences();
  const [league, setLeague] = useState<LeagueId | null>(null);

  useEffect(() => {
    reconcileWatching(events);
  }, [events, reconcileWatching]);

  const watchingCount = prefs.watching.length;
  const watchKeys = useMemo(
    () => new Set(prefs.watching.map((entry) => watchKey(entry.league, entry.eventId))),
    [prefs.watching],
  );

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const event of events) out[event.league] = (out[event.league] ?? 0) + 1;
    return out;
  }, [events]);

  const visible = useMemo(() => {
    const filtered = league ? events.filter((event) => event.league === league) : events;
    return [...filtered].sort((a, b) => feedSortValue(a) - feedSortValue(b));
  }, [events, league]);

  /** Games involving a followed team get pinned above everything else. */
  const { pinned, rest } = useMemo(() => {
    if (!prefs.teams.length) return { pinned: [] as SportEvent[], rest: visible };

    const keys = new Set(prefs.teams.map((team) => `${team.league}:${team.teamId}`));
    const pinnedEvents: SportEvent[] = [];
    const others: SportEvent[] = [];

    for (const event of visible) {
      const followed =
        isMatch(event) &&
        event.competitors.some((c) => keys.has(`${event.league}:${c.team.id}`));
      (followed ? pinnedEvents : others).push(event);
    }

    return { pinned: pinnedEvents, rest: others };
  }, [visible, prefs.teams]);

  /** One-time watches on today's slate — separate from lasting team follows. */
  const watchingToday = useMemo(
    () =>
      visible
        .filter((event) => watchKeys.has(watchKey(event.league, event.id)))
        .sort((a, b) => feedSortValue(a) - feedSortValue(b)),
    [visible, watchKeys],
  );

  const watchingIds = useMemo(
    () => new Set(watchingToday.map((event) => `${event.league}:${event.id}`)),
    [watchingToday],
  );

  if (view === "watching") {
    return (
      <WatchingFeed
        events={events}
        odds={odds}
        watchKeys={watchKeys}
        watchingCount={watchingCount}
        showOdds={prefs.showOdds}
      />
    );
  }

  const restWithoutWatching = rest.filter(
    (event) => !watchingIds.has(`${event.league}:${event.id}`),
  );
  const pinnedWithoutWatching = pinned.filter(
    (event) => !watchingIds.has(`${event.league}:${event.id}`),
  );

  const live = restWithoutWatching.filter((event) => event.status.state === "live");
  const upcoming = restWithoutWatching.filter((event) => event.status.state === "pre");
  const finished = restWithoutWatching.filter(
    (event) => event.status.state === "final" || event.status.state === "postponed",
  );

  // With finalsLast off, results sit inline in kickoff order instead of last.
  const ordered = prefs.finalsLast
    ? [
        { key: "live", label: "Live now", items: live },
        { key: "upcoming", label: "Coming up", items: upcoming },
        { key: "final", label: "Final", items: finished },
      ]
    : [{ key: "all", label: "", items: restWithoutWatching }];

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-[var(--color-line-soft)] bg-[var(--color-ink)]/95 backdrop-blur-xl">
        <ViewChips view="all" watchingCount={watchingCount} />
        <LeagueChips
          leagues={prefs.leagues}
          selected={league}
          onSelect={setLeague}
          counts={counts}
        />
      </div>

      {news.length ? (
        <section className="pt-3">
          <NewsRail items={news} />
        </section>
      ) : null}

      {watchingToday.length ? (
        <section className="pt-4">
          <h2 className="flex items-center gap-2 px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-warn)]">
            <StarIcon className="h-3.5 w-3.5" filled />
            Watching
            <span className="text-[var(--color-faint)] tabular">{watchingToday.length}</span>
          </h2>
          <div className="space-y-2.5 px-4">
            {watchingToday.map((event) => (
              <GameCard
                key={`${event.league}-${event.id}`}
                event={event}
                odds={prefs.showOdds ? odds[event.id] : undefined}
                leaders={event.leaders}
              />
            ))}
          </div>
        </section>
      ) : null}

      {pinnedWithoutWatching.length ? (
        <section className="pt-4">
          <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-warn)]">
            Your teams
          </h2>
          <div className="space-y-2.5 px-4">
            {pinnedWithoutWatching.map((event) => (
              <GameCard
                key={`${event.league}-${event.id}`}
                event={event}
                odds={prefs.showOdds ? odds[event.id] : undefined}
                leaders={event.leaders}
              />
            ))}
          </div>
        </section>
      ) : !watchingToday.length ? (
        <div className="pt-4">
          <FavoritesHint />
        </div>
      ) : null}

      {ordered.map(({ key, label, items }) =>
        items.length ? (
          <section key={key} className="pt-4">
            {label ? (
              <h2 className="flex items-center gap-2 px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                {key === "live" ? (
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--color-live)]" />
                ) : null}
                {label}
                <span className="text-[var(--color-faint)] tabular">{items.length}</span>
              </h2>
            ) : null}
            <div className="space-y-2.5 px-4">
              {items.map((event) => (
                <GameCard
                  key={`${event.league}-${event.id}`}
                  event={event}
                  odds={prefs.showOdds ? odds[event.id] : undefined}
                  leaders={event.leaders}
                />
              ))}
            </div>
          </section>
        ) : null,
      )}

      {!visible.length ? (
        <div className="pt-6">
          <EmptyState
            title="Nothing on the slate"
            hint={
              league
                ? "No games for this league today. Try All, or another day."
                : "No games today for the leagues you follow. Add more in the Me tab."
            }
          />
        </div>
      ) : null}

      <div className="h-6" />
    </>
  );
}

function WatchingFeed({
  events,
  odds,
  watchKeys,
  watchingCount,
  showOdds,
}: {
  events: SportEvent[];
  odds: Record<string, OddsLine>;
  watchKeys: Set<string>;
  watchingCount: number;
  showOdds: boolean;
}) {
  const watched = useMemo(
    () =>
      events
        .filter((event) => watchKeys.has(watchKey(event.league, event.id)))
        .sort(
          (a, b) =>
            new Date(a.status.startsAt).getTime() - new Date(b.status.startsAt).getTime(),
        ),
    [events, watchKeys],
  );

  const byDay = useMemo(() => {
    const groups: { label: string; key: string; items: SportEvent[] }[] = [];
    const index = new Map<string, number>();

    for (const event of watched) {
      const label = formatDayLabel(event.status.startsAt) || "Upcoming";
      const key = event.status.startsAt.slice(0, 10) || label;
      const existing = index.get(key);
      if (existing === undefined) {
        index.set(key, groups.length);
        groups.push({ label, key, items: [event] });
      } else {
        groups[existing].items.push(event);
      }
    }

    return groups;
  }, [watched]);

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-[var(--color-line-soft)] bg-[var(--color-ink)]/95 backdrop-blur-xl">
        <ViewChips view="watching" watchingCount={watchingCount} />
      </div>

      {byDay.length ? (
        byDay.map((group) => (
          <section key={group.key} className="pt-4">
            <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
              {group.label}
              <span className="ml-2 text-[var(--color-faint)] tabular">{group.items.length}</span>
            </h2>
            <div className="space-y-2.5 px-4">
              {group.items.map((event) => (
                <GameCard
                  key={`${event.league}-${event.id}`}
                  event={event}
                  odds={showOdds ? odds[event.id] : undefined}
                  leaders={event.leaders}
                />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="pt-6">
          <EmptyState
            title="Nothing on your watchlist"
            hint="Star any game to track it here. It drops off after the game."
          />
        </div>
      )}

      <div className="h-6" />
    </>
  );
}

function ViewChips({
  view,
  watchingCount,
}: {
  view: "all" | "watching";
  watchingCount: number;
}) {
  return (
    <div className="flex gap-1.5 px-4 pb-1 pt-2" role="group" aria-label="Feed scope">
      <Link
        href="/"
        aria-current={view === "all" ? "page" : undefined}
        className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
          view === "all"
            ? "bg-[var(--color-text)] text-[var(--color-ink)]"
            : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
        }`}
      >
        All Games
      </Link>
      <Link
        href="/?view=watching"
        aria-current={view === "watching" ? "page" : undefined}
        className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
          view === "watching"
            ? "bg-[var(--color-text)] text-[var(--color-ink)]"
            : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
        }`}
      >
        <StarIcon
          className="h-3.5 w-3.5"
          filled={view === "watching" || watchingCount > 0}
        />
        Watching
        {watchingCount > 0 ? (
          <span className="tabular opacity-80">{watchingCount}</span>
        ) : null}
      </Link>
    </div>
  );
}
