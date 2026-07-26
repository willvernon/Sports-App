"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";

/**
 * Personal bet tracking is parked while stats UI/UX is the priority.
 * Route stays so old bookmarks don't 404; lib under components/bets +
 * lib/betting is kept for a later restore.
 */
export default function BetsPage() {
  return (
    <AppShell width="reading" className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Bet tracking</h1>
      <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          Parked for now
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Logging props and tickets you placed elsewhere is on hold so we can
          nail scores, players, and team stats first. It will come back.
        </p>
        <Link
          href="/scores"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Back to scores
        </Link>
      </div>
    </AppShell>
  );
}
