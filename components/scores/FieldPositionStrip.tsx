"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export function FieldPositionStrip({
  awayAbbr,
  homeAbbr,
  downDistanceText,
  possessionText,
  yardLine,
}: {
  awayAbbr: string;
  homeAbbr: string;
  downDistanceText?: string;
  possessionText?: string;
  yardLine?: number;
  possessionTeamSide?: "home" | "away";
  awayLogoUrl?: string;
  homeLogoUrl?: string;
}) {
  const hasYardLine = typeof yardLine === "number" && yardLine >= 0;
  const clamped = hasYardLine ? Math.max(0, Math.min(100, yardLine!)) : 50;
  const pct = `${clamped}%`;
  const showMarker = hasYardLine;

  return (
    <div className="rounded-2xl border border-border/40 bg-card/40 p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="font-semibold">{downDistanceText || ""}</div>
        <div className="text-muted-foreground">{possessionText || ""}</div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="w-10 text-xs font-semibold text-muted-foreground">
          {awayAbbr}
        </div>

        <div className="relative h-3 flex-1 rounded-full bg-muted/40">
          {/* Tick marks */}
          {[0, 20, 50, 80, 100].map((t) => (
            <div
              key={t}
              className="absolute top-0 h-3 w-[2px] bg-white/10"
              style={{ left: `${t}%` }}
            />
          ))}

          {/* Fill to marker */}
          {showMarker && (
            <div
              className={cn(
                "absolute left-0 top-0 h-3 overflow-hidden rounded-full",
                "bg-red-600/60"
              )}
              style={{ width: pct }}
            />
          )}

          {/* Center line */}
          <div className="absolute left-1/2 top-0 h-3 w-[2px] bg-white/20" />

          {/* Football marker */}
          {showMarker && (
            <div
              className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct }}
              aria-label="Ball location"
            >
              <Image
                src="/icons/football.png"
                alt="Football"
                width={18}
                height={18}
                className="h-[18px] w-[18px] object-contain drop-shadow-sm"
              />
            </div>
          )}
        </div>

        <div className="w-10 text-right text-xs font-semibold text-muted-foreground">
          {homeAbbr}
        </div>
      </div>
    </div>
  );
}
