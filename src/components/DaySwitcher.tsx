import Link from "next/link";
import { formatDayLabel } from "@/lib/format";

/**
 * Day navigation. Server-driven via a query param so each day is a real,
 * shareable URL and gets its own cached fetch — no client-side date state to
 * fall out of sync with the rendered slate.
 */
export function DaySwitcher({
  basePath,
  dayOffset,
  extraParams,
}: {
  basePath: string;
  dayOffset: number;
  extraParams?: Record<string, string | undefined>;
}) {
  const buildHref = (offset: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(extraParams ?? {})) {
      if (value) params.set(key, value);
    }
    if (offset !== 0) params.set("day", String(offset));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const date = new Date();
  date.setDate(date.getDate() + dayOffset);

  return (
    <div className="flex items-center gap-1">
      <Link
        href={buildHref(dayOffset - 1)}
        aria-label="Previous day"
        className="rounded-lg px-2 py-1.5 text-[var(--color-muted)] active:bg-[var(--color-surface-2)]"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <path d="m14 6-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>

      <span className="min-w-[86px] text-center text-[13px] font-semibold text-[var(--color-text)]">
        {formatDayLabel(date.toISOString())}
      </span>

      <Link
        href={buildHref(dayOffset + 1)}
        aria-label="Next day"
        className="rounded-lg px-2 py-1.5 text-[var(--color-muted)] active:bg-[var(--color-surface-2)]"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <path d="m10 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}
