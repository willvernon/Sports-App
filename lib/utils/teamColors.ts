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
export function isTooDark(hex: string): boolean {
  const clean = normalize(hex);
  if (!clean) return false;

  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;

  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.12;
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
