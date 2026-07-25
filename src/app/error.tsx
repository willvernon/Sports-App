"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Screen failed to render:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <p className="text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-loss)]">
        Something broke
      </p>
      <h1 className="mt-2 text-[22px] font-bold text-[var(--color-text)]">
        This screen didn&apos;t load
      </h1>
      <p className="mt-2 max-w-xs text-[13.5px] leading-relaxed text-[var(--color-muted)]">
        Usually a hiccup upstream. Try again — the rest of the app still works.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-full bg-[var(--color-text)] px-5 py-2.5 text-[13.5px] font-bold text-[var(--color-ink)]"
      >
        Try again
      </button>
    </main>
  );
}
