import Link from "next/link";
import { timeAgo } from "@/lib/format";
import { LEAGUES } from "@/lib/leagues";
import type { NewsItem } from "@/lib/types";

/** Horizontally scrolling headlines — glanceable without leaving the feed. */
export function NewsRail({ items }: { items: NewsItem[] }) {
  if (!items.length) return null;

  return (
    <div className="rail flex gap-2.5 px-4 pb-1">
      {items.slice(0, 10).map((item) => {
        const league = item.league ? LEAGUES[item.league] : undefined;

        return (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-[236px] shrink-0 flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)] p-3 active:bg-[var(--color-surface-2)]"
          >
            <div>
              {league ? (
                <span
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: league.accent }}
                >
                  {league.label}
                </span>
              ) : null}
              <p className="mt-1 line-clamp-3 text-[13px] font-semibold leading-snug text-[var(--color-text)]">
                {item.headline}
              </p>
            </div>
            <p className="mt-2.5 text-[11px] text-[var(--color-faint)]">
              {item.source} · {timeAgo(item.published)}
            </p>
          </a>
        );
      })}
    </div>
  );
}

/** Stacked list version, used on team and game pages. */
export function NewsList({ items }: { items: NewsItem[] }) {
  if (!items.length) return null;

  return (
    <ul className="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)]">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 bg-[var(--color-surface)] px-3.5 py-3 active:bg-[var(--color-surface-2)]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold leading-snug text-[var(--color-text)]">
                {item.headline}
              </p>
              {item.description ? (
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[var(--color-faint)]">
                  {item.description}
                </p>
              ) : null}
              <p className="mt-1.5 text-[11px] text-[var(--color-faint)]">
                {item.source} · {timeAgo(item.published)}
              </p>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Placeholder shown when a favourites rail has nothing to display yet. */
export function FavoritesHint() {
  return (
    <Link
      href="/me"
      className="mx-4 flex items-center justify-between rounded-[var(--radius-card)] border border-dashed border-[var(--color-line)] px-4 py-3 active:bg-[var(--color-surface)]"
    >
      <span className="text-[13px] text-[var(--color-muted)]">
        Follow teams to pin them — or star a game to watch it once
      </span>
      <span className="text-[13px] font-semibold text-[var(--color-accent)]">Add</span>
    </Link>
  );
}
