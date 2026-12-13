"use client";

import { Star } from "lucide-react";
import { FILTER_TABS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { GamesFilter } from "@/lib/types";

interface GamesFilterMenuProps {
  filter: GamesFilter;
  onFilterChange: (filter: GamesFilter) => void;
}

/**
 * Scope selector: All Games / My Teams / My Leagues / Watching.
 *
 * Previously a native `<select>` — the only one in the app, and the one control
 * that broke the pill language everywhere else. As a chip row every option is
 * one tap instead of two (open menu, then choose), which is the whole point.
 */
export function GamesFilterMenu({
  filter,
  onFilterChange,
}: GamesFilterMenuProps) {
  return (
    <div
      className="-mx-1 flex w-max max-w-full gap-1.5 overflow-x-auto px-1 pb-0.5
        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label="Filter games"
    >
      {FILTER_TABS.map((option) => {
        const active = filter === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onFilterChange(option.value as GamesFilter)}
            className={cn(
              `flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3
              text-[13px] font-medium transition-colors`,
              "active:scale-[0.97]",
              active
                ? "bg-white/10 text-foreground"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}
          >
            {option.value === "watching" && (
              <Star
                className={cn(
                  "h-3.5 w-3.5",
                  active && "fill-yellow-400 text-yellow-400"
                )}
              />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
