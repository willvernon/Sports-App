"use client";

import { useMemo, useState } from "react";
import { feedSortValue } from "@/lib/format";
import type { LeagueId, NewsItem, OddsLine, SportEvent } from "@/lib/types";
import { isMatch } from "@/lib/types";
import { GameCard } from "./GameCard";
import { LeagueChips } from "./LeagueChips";
import { FavoritesHint, NewsRail } from "./NewsRail";
import { usePreferences } from "./PreferencesProvider";
import { EmptyState } from "./ui";

/**
 * The All feed.
 *
 * Everything the user follows, merged into one slate and ordered by urgency —
 * live games first, then what's coming, then results. League filtering happens
 * client-side against the already-loaded slate so it's instant.
 */
export function FeedClient({
  events,
  odds,
  news,
}: {
  events: SportEvent[];
  /** Keyed by event id. */
  odds: Record<string, OddsLine>;
  news: NewsItem[];
}) {
  const { prefs } = usePreferences();
  const [league, setLeague] = useState<LeagueId | null>(null);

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

  const live = rest.filter((event) => event.status.state === "live");
  const upcoming = rest.filter((event) => event.status.state === "pre");
  const finished = rest.filter(
    (event) => event.status.state === "final" || event.status.state === "postponed",
  );

  // With finalsLast off, results sit inline in kickoff order instead of last.
  const ordered = prefs.finalsLast
    ? [
        { key: "live", label: "Live now", items: live },
        { key: "upcoming", label: "Coming up", items: upcoming },
        { key: "final", label: "Final", items: finished },
      ]
    : [{ key: "all", label: "", items: rest }];

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-[var(--color-line-soft)] bg-[var(--color-ink)]/95 backdrop-blur-xl">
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

      {pinned.length ? (
        <section className="pt-4">
          <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-warn)]">
            Your teams
          </h2>
          <div className="space-y-2.5 px-4">
            {pinned.map((event) => (
              <GameCard
                key={event.id}
                event={event}
                odds={prefs.showOdds ? odds[event.id] : undefined}
                leaders={event.leaders}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="pt-4">
          <FavoritesHint />
        </div>
      )}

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
                  key={event.id}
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
