"use client";

import { LEAGUES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { League } from "@/lib/types";

export type SportValue = League | "all";

const SPORTS: { value: SportValue; label: string }[] = [
  { value: "all", label: "All" },
  ...LEAGUES,
];

interface SportSelectorProps {
  value: SportValue;
  onChange: (value: SportValue) => void;
}

export function SportSelector({ value, onChange }: SportSelectorProps) {
  return (
    <div
      className="-mx-1 flex w-max max-w-full gap-1.5 overflow-x-auto px-1 pb-0.5
        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label="Sport"
    >
      {SPORTS.map((sport) => {
        const active = value === sport.value;
        return (
          <button
            key={sport.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(sport.value)}
            className={cn(
              `min-h-[44px] shrink-0 rounded-full px-4 text-sm font-semibold
              transition-colors`,
              "active:scale-[0.97]",
              active
                ? "bg-white text-black"
                : `bg-white/5 text-muted-foreground hover:bg-white/10
                  hover:text-foreground`
            )}
          >
            {sport.label}
          </button>
        );
      })}
    </div>
  );
}
