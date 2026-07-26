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
  // Full labels read better in hero; chips stay single-letter elsewhere.
  const full: Record<InjuryStatus, string> = {
    healthy: "Healthy",
    probable: "Probable",
    questionable: "Questionable",
    doubtful: "Doubtful",
    out: "Out",
    IR: "IR",
  };
  return (
    <span
      title={detail ?? status}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        s.className,
        className
      )}
    >
      <span>{detail ? full[status] : s.label}</span>
      {detail ? (
        <span className="truncate font-medium normal-case tracking-normal opacity-90">
          · {detail.replace(/^[^—-]+[—-]\s*/, "")}
        </span>
      ) : null}
    </span>
  );
}
