"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BottomNav } from "./BottomNav";
import { Header } from "./Header";

/**
 * The one app shell.
 *
 * Every page previously repeated `min-h-screen bg-background pb-20 md:pb-0` +
 * `<Header/>` + `<main class="container max-w-2xl ...">` + `<BottomNav/>`,
 * six times over. Centralising it means desktop layout is changed in one place
 * instead of six, and the pages stop drifting apart.
 *
 * `width` picks the content measure:
 *   - `feed`    fills the viewport up to a wide cap — for card grids and tables
 *   - `wide`    a roomy column — dashboards with multi-column stat blocks
 *   - `reading` the original narrow column — for detail and form pages, where
 *               long line lengths hurt more than empty space does
 *
 * `className` is merged last, so a page can override the measure directly
 * (e.g. `max-w-3xl`) without needing a new named size.
 */
export function AppShell({
  children,
  width = "reading",
  className,
}: {
  children: ReactNode;
  width?: "feed" | "wide" | "reading";
  className?: string;
}) {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      <main
        className={cn(
          "mx-auto w-full px-4 py-4 md:px-6 md:py-6",
          width === "feed"
            ? // Wide enough for a four-up card grid on a large monitor without
              // letting rows stretch to an unreadable width on ultrawides.
              "max-w-[1680px] lg:px-8"
            : width === "wide"
              ? "max-w-5xl"
              : "max-w-2xl",
          className
        )}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
