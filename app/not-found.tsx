import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";

export default function NotFoundPage() {
  return (
    <AppShell width="reading">
      <div className="rounded-2xl bg-white/[0.04] px-6 py-12 text-center">
        <h1 className="text-lg font-semibold">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          That link doesn’t match a scores, team, player, or search page.
        </p>
        <Link
          href="/scores"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
        >
          Back to scores
        </Link>
      </div>
    </AppShell>
  );
}
