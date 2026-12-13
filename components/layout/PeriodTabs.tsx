"use client";

import { cn } from "@/lib/utils";
import type { DateScope } from "@/lib/types";

const PERIODS: { value: DateScope; label: string; shortLabel: string }[] = [
  { value: "previous", label: "Last week", shortLabel: "Week" },
  { value: "yesterday", label: "Yesterday", shortLabel: "Yday" },
  { value: "today", label: "Today", shortLabel: "Today" },
  { value: "upcoming", label: "Upcoming", shortLabel: "Up" },
];

interface PeriodTabsProps {
  value: DateScope;
  onChange: (value: DateScope) => void;
}

export function PeriodTabs({ value, onChange }: PeriodTabsProps) {
  return (
    <div
      className="flex min-w-0 items-center gap-0.5 rounded-full bg-white/5 p-1
        sm:gap-1"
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
            aria-label={period.label}
            title={period.label}
            onClick={() => onChange(period.value)}
            className={cn(
              `min-h-[44px] min-w-0 flex-1 rounded-full px-1.5 py-1.5
              text-center text-xs font-medium transition-colors sm:px-2.5
              sm:text-sm`,
              active
                ? "bg-white/15 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="sm:hidden">{period.shortLabel}</span>
            <span className="hidden sm:inline">{period.label}</span>
          </button>
        );
      })}
    </div>
  );
}
