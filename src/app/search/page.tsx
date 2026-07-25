"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePreferences } from "@/components/PreferencesProvider";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { EmptyState, Skeleton } from "@/components/ui";
import { LEAGUES } from "@/lib/leagues";
import type { SearchResult } from "@/lib/types";

/**
 * Universal search.
 *
 * Its own tab, autofocused, debounced, and searching players + teams together
 * in one list — looking up a stat line should be type-and-tap, not
 * pick-a-category-then-type. Recent searches persist so repeat lookups (your
 * quarterback, your rival) are a single tap.
 */
export default function SearchPage() {
  const { prefs } = usePreferences();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<SearchResult[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("sports_recent_searches");
      if (stored) setRecent(JSON.parse(stored) as SearchResult[]);
    } catch {
      // A corrupt entry just means no history; not worth surfacing.
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const id = ++requestId.current;

    // Debounce so typing doesn't fire a request per keystroke.
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const payload = (await response.json()) as { results: SearchResult[] };
        if (id === requestId.current) setResults(payload.results);
      } catch {
        if (id === requestId.current) setResults([]);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const remember = (result: SearchResult) => {
    const next = [result, ...recent.filter((item) => item.href !== result.href)].slice(0, 8);
    setRecent(next);
    try {
      window.localStorage.setItem("sports_recent_searches", JSON.stringify(next));
    } catch {
      // Private mode / quota — history is a nicety, not a requirement.
    }
  };

  const grouped = useMemo(() => {
    const players = results.filter((result) => result.type === "player");
    const teams = results.filter((result) => result.type === "team");
    return [
      { label: "Players", items: players },
      { label: "Teams", items: teams },
    ].filter((group) => group.items.length > 0);
  }, [results]);

  const showRecent = query.trim().length < 2 && recent.length > 0;

  return (
    <main>
      <header className="px-4 pb-2 pt-3">
        <h1 className="pb-2 text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
          Search
        </h1>

        <div className="flex items-center gap-2 rounded-xl bg-[var(--color-surface-2)] px-3 py-2.5">
          <SearchIcon className="h-[18px] w-[18px] text-[var(--color-faint)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Players, teams…"
            aria-label="Search players and teams"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--color-text)] outline-none placeholder:text-[var(--color-faint)]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="text-[var(--color-faint)]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </header>

      {loading ? (
        <div className="space-y-2 px-4 pt-3">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : null}

      {!loading && showRecent ? (
        <section className="pt-2">
          <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Recent
          </h2>
          <ResultList items={recent} onSelect={remember} />
        </section>
      ) : null}

      {!loading && grouped.map((group) => (
        <section key={group.label} className="pt-3">
          <h2 className="px-4 pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            {group.label}
          </h2>
          <ResultList items={group.items} onSelect={remember} />
        </section>
      ))}

      {!loading && query.trim().length >= 2 && !results.length ? (
        <div className="pt-6">
          <EmptyState
            title={`No results for "${query.trim()}"`}
            hint="Try a full last name, or a team's city."
          />
        </div>
      ) : null}

      {!loading && !showRecent && query.trim().length < 2 ? (
        <div className="px-4 pt-4">
          <p className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Jump to a league
          </p>
          <div className="flex flex-wrap gap-1.5">
            {prefs.leagues.map((id) => (
              <Link
                key={id}
                href={`/scores?league=${id}`}
                className="rounded-full px-3.5 py-1.5 text-[13px] font-bold"
                style={{ background: `${LEAGUES[id].accent}24`, color: LEAGUES[id].accent }}
              >
                {LEAGUES[id].label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="h-6" />
    </main>
  );
}

function ResultList({
  items,
  onSelect,
}: {
  items: SearchResult[];
  onSelect: (result: SearchResult) => void;
}) {
  return (
    <ul className="mx-4 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)]">
      {items.map((result) => {
        const league = LEAGUES[result.league];

        return (
          <li key={`${result.type}-${result.league}-${result.id}`}>
            <Link
              href={result.href}
              onClick={() => onSelect(result)}
              className="flex items-center gap-3 border-b border-[var(--color-line-soft)] bg-[var(--color-surface)] px-3.5 py-3 last:border-0 active:bg-[var(--color-surface-2)]"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                style={{ background: `${league.accent}24`, color: league.accent }}
              >
                {league.label.slice(0, 4)}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-[var(--color-text)]">
                  {result.title}
                </span>
                {result.subtitle ? (
                  <span className="block truncate text-[12px] text-[var(--color-faint)]">
                    {result.subtitle}
                  </span>
                ) : null}
              </span>

              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--color-faint)]">
                {result.type}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
