"use client";

import { ChevronDown } from "lucide-react";
import { FILTER_TABS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { GamesFilter } from "@/lib/types";

interface GamesFilterMenuProps {
  filter: GamesFilter;
  onFilterChange: (filter: GamesFilter) => void;
}

export function GamesFilterMenu({
  filter,
  onFilterChange,
}: GamesFilterMenuProps) {
  return (
    <div className="relative shrink-0">
      <select
        className={cn(
          "appearance-none rounded-full border border-white/10 bg-white/5 py-2 pl-4 pr-9",
          "min-h-[44px] text-sm font-medium text-foreground outline-none",
          "focus-visible:ring-2 focus-visible:ring-primary/50"
        )}
        value={filter}
        onChange={(e) => onFilterChange(e.target.value as GamesFilter)}
        aria-label="Filter games"
      >
        {FILTER_TABS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
