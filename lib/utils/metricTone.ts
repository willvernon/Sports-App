/**
 * Colour tone for a ranked metric vs its positional peer pool.
 *
 * Matches the team league-benchmark language: teal when above mid-pack,
 * amber when below. Neutral when we have no percentile yet.
 */
export type MetricTone = "above" | "below" | "neutral";

export function metricTone(percentile?: number): MetricTone {
  if (typeof percentile !== "number" || Number.isNaN(percentile)) {
    return "neutral";
  }
  return percentile >= 50 ? "above" : "below";
}

/** Inline styles for value text / rank chips. */
export function metricToneStyles(percentile?: number): {
  color?: string;
  background?: string;
} {
  const tone = metricTone(percentile);
  if (tone === "neutral") return {};
  const color =
    tone === "above" ? "hsl(var(--above))" : "hsl(var(--below))";
  const background =
    tone === "above"
      ? "hsl(var(--above) / 0.16)"
      : "hsl(var(--below) / 0.16)";
  return { color, background };
}

/** 1st, 2nd, 3rd, 43rd — not "43th". */
export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function metricRankSummary(
  label: string,
  rank?: number,
  poolSize?: number,
  percentile?: number,
  position?: string
): string | undefined {
  if (typeof rank !== "number") return undefined;
  const pool =
    typeof poolSize === "number"
      ? ` of ${poolSize}${position ? ` ${position}s` : ""}`
      : "";
  const pct =
    typeof percentile === "number"
      ? ` · ${ordinal(Math.round(percentile))} percentile`
      : "";
  return `${label}: #${rank}${pool}${pct}`;
}
