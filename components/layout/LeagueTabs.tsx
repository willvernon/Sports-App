"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEAGUES } from "@/lib/constants";
import type { League } from "@/lib/types";
import { useSwipe } from "@/lib/hooks/useSwipe";

interface LeagueTabsProps {
  value: League;
  onChange: (value: League) => void;
}

export function LeagueTabs({ value, onChange }: LeagueTabsProps) {
  const currentIndex = LEAGUES.findIndex((l) => l.value === value);

  const swipeRef = useSwipe<HTMLDivElement>(
    {
      onSwipeLeft: () => {
        if (currentIndex < LEAGUES.length - 1) {
          onChange(LEAGUES[currentIndex + 1].value as League);
        }
      },
      onSwipeRight: () => {
        if (currentIndex > 0) {
          onChange(LEAGUES[currentIndex - 1].value as League);
        }
      },
    },
    { threshold: 50 }
  );

  return (
    <div className="bg-black">
      <div ref={swipeRef} className="container px-4 py-3 md:px-6">
        <Tabs value={value} onValueChange={(v) => onChange(v as League)}>
          <TabsList
            className="hide-scrollbar w-full justify-start overflow-x-auto"
          >
            {LEAGUES.map((league) => (
              <TabsTrigger key={league.value} value={league.value}>
                {league.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}
