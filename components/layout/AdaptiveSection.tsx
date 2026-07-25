"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A section that is tabbed on small screens and always-visible on large ones.
 *
 * Tabs exist because a phone has no room, not because hiding information is
 * good. On a desktop there *is* room, so making someone click through five tabs
 * to compare a roster against a schedule is a self-inflicted cost. Above `xl`
 * every section renders at once in a grid; below it, the tab bar behaves
 * exactly as before.
 *
 * All sections stay mounted either way — the data hooks run regardless, so
 * there is nothing to save by unmounting, and keeping them mounted means no
 * refetch flicker when switching tabs on mobile.
 */
export function AdaptiveSection({
  id,
  activeId,
  title,
  action,
  className,
  children,
}: {
  id: string;
  /** The currently selected tab; only governs layout below `xl`. */
  activeId: string;
  /** Shown as a heading on desktop, where there's no tab label to rely on. */
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const isActive = activeId === id;

  return (
    <section
      aria-labelledby={`${id}-heading`}
      // Visibility is pure CSS rather than conditional rendering: it keeps the
      // markup identical between server and client, so there is no hydration
      // mismatch and no need for a media-query hook.
      className={cn(isActive ? "block" : "hidden", "xl:block", className)}
    >
      {/*
        One heading element, not two — a second copy for mobile would duplicate
        the id and break the aria-labelledby reference. Below `xl` the tab label
        already names the section visually, so the heading is screen-reader-only
        there and becomes visible where the tabs disappear.
      */}
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <h2
          id={`${id}-heading`}
          className="text-sm font-semibold text-muted-foreground max-xl:sr-only"
        >
          {title}
        </h2>
        {action}
      </div>

      {children}
    </section>
  );
}
