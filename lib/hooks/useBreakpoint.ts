"use client";

import { useEffect, useState } from "react";

export type Breakpoint = "phone" | "tablet" | "desktop";

const TABLET_MIN = 768;
const DESKTOP_MIN = 1280;

function resolveBreakpoint(width: number): Breakpoint {
  if (width >= DESKTOP_MIN) return "desktop";
  if (width >= TABLET_MIN) return "tablet";
  return "phone";
}

/**
 * Store-layout breakpoints:
 * phone < 768 · tablet 768–1279 · desktop ≥ 1280
 */
export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>("phone");

  useEffect(() => {
    const update = () => setBp(resolveBreakpoint(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return bp;
}

/** PowerWall tile count by breakpoint (master plan §4.8). */
export function powerWallTileCount(bp: Breakpoint): number {
  if (bp === "desktop") return 8;
  if (bp === "tablet") return 6;
  return 4; // phone peeks ~1.4; data can supply more for swipe
}

/** Game log column caps (master plan §4.11). */
export function gameLogColumnCap(bp: Breakpoint): number {
  if (bp === "desktop") return 12;
  if (bp === "tablet") return 7;
  return 5;
}
