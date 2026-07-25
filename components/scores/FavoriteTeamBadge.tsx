"use client";

import { useState } from "react";
import Image from "next/image";
import type { DateTeamInfo } from "@/lib/types";

interface FavoriteTeamBadgeProps {
  teams: DateTeamInfo[];
  className?: string;
}

export function FavoriteTeamBadge({
  teams,
  className = "",
}: FavoriteTeamBadgeProps) {
  const [imgError, setImgError] = useState(false);

  if (teams.length === 0) return null;

  const primaryTeam = teams[0];
  const overflowCount = teams.length - 1;

  return (
    <div
      className={`relative ${className}`}
      title={
        teams.length === 1
          ? primaryTeam.abbreviation
          : `${primaryTeam.abbreviation} +${overflowCount} more`
      }
    >
      {imgError ? (
        <div
          className="flex h-7 w-7 items-center justify-center rounded-full
            bg-white/10 text-[9px] font-bold text-white drop-shadow-lg"
        >
          {primaryTeam.abbreviation}
        </div>
      ) : (
        <Image
          src={primaryTeam.logoUrl}
          alt=""
          role="presentation"
          width={28}
          height={28}
          className="object-contain drop-shadow-lg"
          onError={() => setImgError(true)}
        />
      )}

      {overflowCount > 0 && (
        <div
          className="absolute -bottom-0.5 -right-2 flex h-3.5 w-3.5 items-center
            justify-center rounded-full bg-primary/30 text-[8px] font-bold
            leading-none text-white ring-1 ring-primary"
        >
          +{overflowCount}
        </div>
      )}
    </div>
  );
}
