"use client";

import Image from "next/image";
import type { League } from "@/lib/types";

function getPossessionIconSrc(league: League) {
  return league === "NFL" || league === "CFB"
    ? "/icons/football.png"
    : "/icons/basketball.png";
}

function getPossessionIconAlt(league: League) {
  return league === "NFL" || league === "CFB" ? "Football" : "Basketball";
}

export function PossessionIndicator({
  league,
  size = 18,
  className,
}: {
  league: League;
  size?: number;
  className?: string;
}) {
  const src = getPossessionIconSrc(league);
  const alt = getPossessionIconAlt(league);

  return (
    <span
      className={className}
      aria-label="Possession"
      title="Possession"
    >
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="object-contain"
        priority={false}
      />
    </span>
  );
}


