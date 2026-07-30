/**
 * Team colour resolution.
 *
 * Team primaries are stored as bare hex (no `#`) and many of them — Ravens
 * purple, Raiders black, Jets green — are close to invisible on this app's pure
 * black background. These helpers pick a colour that actually reads.
 *
 * The logic originated inside `components/scores/HeadToHeadCompare.tsx`; it
 * lives here so the game card, comparison bars and win-probability bars all
 * tint identically instead of drifting apart.
 */

function normalize(hex?: string): string | undefined {
  if (!hex) return undefined;
  const clean = hex.replace("#", "").trim();
  return clean.length === 6 ? clean : undefined;
}

/**
 * True when a hex colour is too dark to be visible on a dark background.
 * Uses ITU-R BT.709 relative luminance.
 */
function relativeLuminance(hex: string): number | null {
  const clean = normalize(hex);
  if (!clean) return null;

  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;

  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function isTooDark(hex: string): boolean {
  const lum = relativeLuminance(hex);
  if (lum == null) return false;
  return lum < 0.12;
}

export function isTooLight(hex: string): boolean {
  const lum = relativeLuminance(hex);
  if (lum == null) return false;
  return lum > 0.78;
}

/**
 * One plate for every crest so a grid of cards reads as a system, not a mix of
 * white and charcoal discs.
 *
 * Mid neutral (~zinc-400) keeps contrast for both black ink and white marks —
 * better than pure white (washes white logos) or pure slate (kills black logos).
 * Team colour is intentionally not used on the plate so the row stays uniform.
 */
export function logoPlateStyle(_primary?: string, _alternate?: string): {
  background: string;
  boxShadow: string;
} {
  return {
    background: "linear-gradient(165deg, #d4d4d8 0%, #a1a1aa 100%)",
    boxShadow:
      "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.28)",
  };
}

/** Raise each channel to a minimum so a near-black colour becomes visible. */
export function lightenColor(hex: string): string {
  const clean = normalize(hex);
  if (!clean) return hex;

  const channels = [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];

  return channels
    .map((channel) => Math.max(channel, 100).toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Pick a visible colour: prefer the primary, swap to the alternate when the
 * primary is too dark, and lighten as a last resort.
 *
 * Returns bare hex (no `#`) to match how colours are stored.
 */
export function resolveTeamColor(
  primary?: string,
  alternate?: string
): string | undefined {
  const clean = normalize(primary);
  if (!clean) return undefined;
  if (!isTooDark(clean)) return clean;

  const alt = normalize(alternate);
  if (alt && !isTooDark(alt)) return alt;

  return lightenColor(clean);
}

/** Same as `resolveTeamColor` but CSS-ready, with a neutral fallback. */
export function teamCssColor(
  primary?: string,
  alternate?: string,
  fallback = "rgba(255,255,255,0.45)"
): string {
  const resolved = resolveTeamColor(primary, alternate);
  return resolved ? `#${resolved}` : fallback;
}

/** CSS colour at a given alpha, for fills and tinted surfaces. */
export function teamCssColorAlpha(
  alpha: number,
  primary?: string,
  alternate?: string
): string {
  const resolved = resolveTeamColor(primary, alternate);
  if (!resolved) return `rgba(255,255,255,${alpha})`;

  const r = parseInt(resolved.slice(0, 2), 16);
  const g = parseInt(resolved.slice(2, 4), 16);
  const b = parseInt(resolved.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex: string): number {
  const clean = normalize(hex);
  if (!clean) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * True when two team colours would read as one continuous bar on a 4px strip
 * (same gold, both near-black after lightening, etc.).
 */
export function colorsAreSimilar(
  a?: string,
  b?: string,
  threshold = 0.14
): boolean {
  const na = normalize(a?.replace("#", ""));
  const nb = normalize(b?.replace("#", ""));
  if (!na || !nb) return false;
  if (na.toLowerCase() === nb.toLowerCase()) return true;

  const la = luminance(na);
  const lb = luminance(nb);
  if (Math.abs(la - lb) > threshold) return false;

  const dr =
    parseInt(na.slice(0, 2), 16) - parseInt(nb.slice(0, 2), 16);
  const dg =
    parseInt(na.slice(2, 4), 16) - parseInt(nb.slice(2, 4), 16);
  const db =
    parseInt(na.slice(4, 6), 16) - parseInt(nb.slice(4, 6), 16);
  // Euclidean RGB distance, normalized 0–1-ish.
  const dist = Math.sqrt(dr * dr + dg * dg + db * db) / 441;
  return dist < 0.22;
}

/**
 * Pair of CSS colours for a split bar. Prefer each team's primary/alt, but if
 * they collide, push the second side onto its alternate or a lightened variant
 * so the split stays legible.
 */
export function resolveSplitBarColors(
  leftPrimary?: string,
  leftAlt?: string,
  rightPrimary?: string,
  rightAlt?: string
): { left: string; right: string } {
  let leftHex = resolveTeamColor(leftPrimary, leftAlt);
  let rightHex = resolveTeamColor(rightPrimary, rightAlt);

  if (leftHex && rightHex && colorsAreSimilar(leftHex, rightHex)) {
    // Prefer the other side's alternate if it actually differs.
    const rightAltOnly = normalize(rightAlt);
    if (
      rightAltOnly &&
      !colorsAreSimilar(leftHex, rightAltOnly) &&
      !isTooDark(rightAltOnly)
    ) {
      rightHex = rightAltOnly;
    } else {
      const leftAltOnly = normalize(leftAlt);
      if (
        leftAltOnly &&
        !colorsAreSimilar(leftAltOnly, rightHex) &&
        !isTooDark(leftAltOnly)
      ) {
        leftHex = leftAltOnly;
      } else {
        // Last resort: lighten one side so the join still reads.
        rightHex = lightenColor(rightHex);
        if (colorsAreSimilar(leftHex, rightHex)) {
          leftHex = lightenColor(leftHex);
        }
      }
    }
  }

  return {
    left: leftHex ? `#${leftHex}` : "rgba(255,255,255,0.45)",
    right: rightHex ? `#${rightHex}` : "rgba(255,255,255,0.55)",
  };
}
