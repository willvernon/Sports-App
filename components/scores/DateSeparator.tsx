"use client";

import { formatDateLabel } from "@/lib/utils/date";

interface DateSeparatorProps {
  date: string;
  timezone?: string;
}

export function DateSeparator({ date, timezone }: DateSeparatorProps) {
  const label = formatDateLabel(date, timezone);

  return (
    <div className="my-6 flex items-center gap-3">
      <div
        className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20
          to-white/20"
      />
      <div
        className="px-2 text-xs font-medium uppercase tracking-wider
          text-muted-foreground"
      >
        {label}
      </div>
      <div
        className="h-px flex-1 bg-gradient-to-l from-transparent via-white/20
          to-white/20"
      />
    </div>
  );
}
