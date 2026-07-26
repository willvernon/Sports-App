"use client";

import type { InjuryStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Record<
  InjuryStatus,
  { label: string; className: string }
> = {
  healthy: {
    label: "Healthy",
    className: "bg-white/10 text-muted-foreground",
  },
  probable: {
    label: "P",
    className: "bg-sky-500/20 text-sky-300",
  },
  questionable: {
    label: "Q",
    className: "bg-amber-500/20 text-amber-300",
  },
  doubtful: {
    label: "D",
    className: "bg-orange-500/20 text-orange-300",
  },
  out: {
    label: "O",
    className: "bg-red-500/20 text-red-300",
  },
  IR: {
    label: "IR",
    className: "bg-red-500/25 text-red-200",
  },
};

export function InjuryBadge({
  status,
  detail,
  className,
}: {
  status: InjuryStatus;
  detail?: string;
  className?: string;
}) {
  if (status === "healthy") return null;
  const s = STYLES[status];
  return (
    <span
      title={detail ?? status}
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        s.className,
        className
      )}
    >
      {s.label}
      {detail ? (
        <span className="ml-1 font-medium normal-case tracking-normal opacity-90">
          · {detail}
        </span>
      ) : null}
    </span>
  );
}
