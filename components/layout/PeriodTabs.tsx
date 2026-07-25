"use client";

import { cn } from "@/lib/utils";
import type { DateScope } from "@/lib/types";

const PERIODS: { value: DateScope; label: string }[] = [
  { value: "yesterday", label: "Yesterday" },
  { value: "today", label: "Today" },
  { value: "upcoming", label: "Upcoming" },
];

interface PeriodTabsProps {
  value: DateScope;
  onChange: (value: DateScope) => void;
}

export function PeriodTabs({ value, onChange }: PeriodTabsProps) {
  return (
    <div
      className="flex items-center gap-1 rounded-full bg-white/5 p-1"
      role="group"
      aria-label="Date range"
    >
      {PERIODS.map((period) => {
        const active = value === period.value;
        return (
          <button
            key={period.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(period.value)}
            className={cn(
              "min-h-[44px] flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-white/15 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {period.label}
          </button>
        );
      })}
    </div>
  );
}
