/**
 * Zone color permanence — each stat category owns one color forever.
 * Amber always means Splits. Gold always means Props. Never reuse.
 */
import tokens from "./tokens.json";

export type ZoneId = keyof typeof tokens.zone;

export type ZoneToken = {
  hex: string;
  label: string;
  icon: string;
};

export const ZONES = tokens.zone as Record<ZoneId, ZoneToken>;

export const ZONE_ORDER = {
  player: tokens.loop.player as ZoneId[],
  team: tokens.loop.team as ZoneId[],
  game: tokens.loop.game as ZoneId[],
} as const;

export function getZone(id: ZoneId): ZoneToken {
  return ZONES[id];
}

export function zoneCssVar(id: ZoneId): string {
  return `var(--zone-${id})`;
}

/** CSS custom-property name for a zone color. */
export function zoneVarName(id: ZoneId): `--zone-${string}` {
  return `--zone-${id}`;
}
