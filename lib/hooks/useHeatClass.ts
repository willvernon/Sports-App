"use client";

import {
  type HeatClass,
  percentileToHeatClass,
  rankToHeatClass,
  heatGlyph,
  heatFillColor,
  formatPercentile,
} from "@/tokens/heat";

/**
 * Derive heat class + colorblind-safe glyph from a percentile (0–100).
 */
export function useHeatClass(percentile: number | undefined) {
  if (percentile === undefined) {
    return {
      heatClass: "heat-neutral" as HeatClass,
      glyph: "—" as const,
      fill: heatFillColor("heat-neutral"),
      label: undefined as string | undefined,
    };
  }
  const heatClass = percentileToHeatClass(percentile);
  return {
    heatClass,
    glyph: heatGlyph(heatClass),
    fill: heatFillColor(heatClass),
    label: formatPercentile(percentile),
  };
}

export function useRankHeat(
  rank: number,
  of: number,
  higherIsBetter = true
) {
  const heatClass = rankToHeatClass(rank, of, higherIsBetter);
  return {
    heatClass,
    glyph: heatGlyph(heatClass),
    fill: heatFillColor(heatClass),
  };
}
