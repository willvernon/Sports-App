import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <p className="text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-faint)]">
        Not found
      </p>
      <h1 className="mt-2 text-[22px] font-bold text-[var(--color-text)]">
        We couldn&apos;t find that
      </h1>
      <p className="mt-2 max-w-xs text-[13.5px] leading-relaxed text-[var(--color-muted)]">
        The game, team or player may have moved, or the season may be over.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-full bg-[var(--color-text)] px-5 py-2.5 text-[13.5px] font-bold text-[var(--color-ink)]"
      >
        Back to All
      </Link>
    </main>
  );
}
