"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FILTER_TABS } from "@/lib/constants";
import { Star } from "lucide-react";

interface FilterTabsProps {
  value: "all" | "teams" | "watching";
  onChange: (value: "all" | "teams" | "watching") => void;
}

export function FilterTabs({ value, onChange }: FilterTabsProps) {
  return (
    <div className="bg-black">
      <div className="container px-4 py-3 md:px-6">
        <Tabs value={value} onValueChange={(v) => onChange(v as any)}>
          <TabsList className="w-full justify-start gap-2">
            {FILTER_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="gap-1.5"
              >
                {tab.value === "watching" && <Star className="h-3.5 w-3.5" />}
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}
