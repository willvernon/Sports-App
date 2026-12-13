/**
 * Heat scale: percentile → visual treatment class.
 * Color is always paired with a glyph or text value (colorblind safety).
 */
import tokens from "./tokens.json";

export type HeatClass =
  | "heat-pos-3"
  | "heat-pos-2"
  | "heat-pos-1"
  | "heat-neutral"
  | "heat-neg-1"
  | "heat-neg-2"
  | "heat-neg-3";

export const HEAT_CLASSES: HeatClass[] = [
  "heat-pos-3",
  "heat-pos-2",
  "heat-pos-1",
  "heat-neutral",
  "heat-neg-1",
  "heat-neg-2",
  "heat-neg-3",
];

/**
 * Map a 0–100 percentile to a heat class.
 * Higher percentile = more positive (emerald). Lower = more negative (red).
 */
export function percentileToHeatClass(percentile: number): HeatClass {
  const p = clamp(percentile, 0, 100);
  if (p >= 90) return "heat-pos-3";
  if (p >= 75) return "heat-pos-2";
  if (p >= 60) return "heat-pos-1";
  if (p >= 40) return "heat-neutral";
  if (p >= 25) return "heat-neg-1";
  if (p >= 10) return "heat-neg-2";
  return "heat-neg-3";
}

/**
 * Rank → percentile approximation for "X of N" rankings.
 * Rank 1 of 30 ≈ 100th percentile (best). Rank N ≈ ~0.
 * Flip with `higherIsBetter: false` for defensive metrics where lower is better.
 */
export function rankToPercentile(
  rank: number,
  of: number,
  higherIsBetter = true
): number {
  if (of <= 1) return 50;
  const raw = ((of - rank) / (of - 1)) * 100;
  return higherIsBetter ? raw : 100 - raw;
}

export function rankToHeatClass(
  rank: number,
  of: number,
  higherIsBetter = true
): HeatClass {
  return percentileToHeatClass(rankToPercentile(rank, of, higherIsBetter));
}

/** 10-segment bar fill count from percentile. */
export function percentileToSegments(percentile: number): number {
  return Math.round(clamp(percentile, 0, 100) / 10);
}

/** Solid fill color for bars/glyphs tied to heat direction. */
export function heatFillColor(heat: HeatClass): string {
  if (heat.startsWith("heat-pos")) return tokens.heatSolid.positive;
  if (heat.startsWith("heat-neg")) return tokens.heatSolid.negative;
  return tokens.heatSolid.neutral;
}

/** Trend glyph for colorblind pairing (never color alone). */
export function heatGlyph(heat: HeatClass): "▲" | "▼" | "—" {
  if (heat.startsWith("heat-pos")) return "▲";
  if (heat.startsWith("heat-neg")) return "▼";
  return "—";
}

export function formatPercentile(percentile: number): string {
  const p = Math.round(clamp(percentile, 0, 100));
  const suffix =
    p % 10 === 1 && p !== 11
      ? "st"
      : p % 10 === 2 && p !== 12
        ? "nd"
        : p % 10 === 3 && p !== 13
          ? "rd"
          : "th";
  return `${p}${suffix}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
