"use client";

import Image from "next/image";
import { Star, Trophy } from "lucide-react";
import type { GameSpecialType, League, NFLGameType } from "@/lib/types";
import { getBadgePath } from "@/lib/nfl/gameTypes";
import { cn } from "@/lib/utils";

const NFL_IMAGE_TYPES = new Set<GameSpecialType>([
  "mnf",
  "tnf",
  "wild_card",
  "divisional",
  "conference",
  "super_bowl",
]);

const LABELS: Record<GameSpecialType, string> = {
  playoffs: "Playoffs",
  all_star: "All-Star",
  championship: "Championship",
  wild_card: "Wild Card",
  divisional: "Divisional",
  conference: "Conference",
  super_bowl: "Super Bowl",
  mnf: "Monday Night",
  tnf: "Thursday Night",
};

function championshipLabel(league?: League): string {
  switch (league) {
    case "NBA":
      return "Finals";
    case "NFL":
      return "Super Bowl";
    case "CFB":
      return "Title Game";
    case "CBB":
      return "Final Four";
    default:
      return "Championship";
  }
}

interface SpecialGameBadgeProps {
  type: GameSpecialType;
  league?: League;
  className?: string;
  /** Compact image-only for NFL asset types; text chip for others */
  size?: "sm" | "md";
}

export function SpecialGameBadge({
  type,
  league,
  className,
  size = "sm",
}: SpecialGameBadgeProps) {
  if (NFL_IMAGE_TYPES.has(type)) {
    const path = getBadgePath(type as NFLGameType);
    if (path) {
      const px = size === "md" ? 36 : 28;
      return (
        <span
          className={cn("relative inline-flex shrink-0", className)}
          title={LABELS[type]}
        >
          <Image
            src={path}
            alt={LABELS[type]}
            width={px}
            height={px}
            className="object-contain drop-shadow-md"
          />
        </span>
      );
    }
  }

  const label =
    type === "championship" ? championshipLabel(league) : LABELS[type];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5",
        "text-[10px] font-bold uppercase tracking-[0.08em]",
        "ring-1 ring-inset",
        type === "playoffs" &&
          "bg-red-500/15 text-red-300 ring-red-400/35",
        type === "all_star" &&
          "bg-sky-400/15 text-sky-200 ring-sky-300/40",
        type === "championship" &&
          "bg-amber-400/15 text-amber-200 ring-amber-300/45",
        className
      )}
      title={label}
    >
      {type === "all_star" && <Star className="h-2.5 w-2.5 fill-current" aria-hidden />}
      {type === "championship" && <Trophy className="h-2.5 w-2.5" aria-hidden />}
      {label}
    </span>
  );
}

export function getSpecialTypeLabel(
  type: GameSpecialType,
  league?: League
): string {
  if (type === "championship") return championshipLabel(league);
  return LABELS[type];
}
