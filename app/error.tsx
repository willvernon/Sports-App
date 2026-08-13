"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { AppShell } from "@/components/layout/AppShell";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <AppShell width="reading">
      <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Reload this screen to try again. If it keeps happening, head back to
          scores.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
          >
            Try again
          </button>
          <a
            href="/scores"
            className="inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-white/10"
          >
            Back to scores
          </a>
        </div>
      </div>
    </AppShell>
  );
}
