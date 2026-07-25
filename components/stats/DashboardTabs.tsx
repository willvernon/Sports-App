"use client";

import { cn } from "@/lib/utils";

interface DashboardTabsProps<T extends string> {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function DashboardTabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: DashboardTabsProps<T>) {
  return (
    <div
      className={cn(
        "sticky top-14 z-30 -mx-4 border-b border-white/5 bg-background/95 px-4 backdrop-blur md:-mx-6 md:px-6",
        className
      )}
      role="tablist"
    >
      <div className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = value === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={cn(
                "min-h-[40px] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors active:scale-[0.97]",
                active
                  ? "bg-white text-black"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
