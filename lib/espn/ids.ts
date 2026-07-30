import type { League } from "@/lib/types";

const LEAGUE_PREFIX: Record<League, string> = {
  NFL: "NFL",
  NBA: "NBA",
  CFB: "CFB",
  CBB: "CBB",
};

const LEAGUE_SET = new Set<string>(Object.keys(LEAGUE_PREFIX));

/** Stable app id for a team — ESPN team ids collide across sports. */
export function teamId(league: League, espnTeamId: string): string {
  return `${LEAGUE_PREFIX[league]}-${espnTeamId}`;
}

/** Stable app id for a game event. */
export function gameId(league: League, espnEventId: string): string {
  return `${LEAGUE_PREFIX[league]}-${espnEventId}`;
}

export function parsePrefixedId(
  id: string
): { league: League; espnId: string } | null {
  const dash = id.indexOf("-");
  if (dash <= 0) return null;
  const prefix = id.slice(0, dash);
  const espnId = id.slice(dash + 1);
  if (!espnId || !LEAGUE_SET.has(prefix)) return null;
  return { league: prefix as League, espnId };
}

export function parseGameId(
  id: string
): { league: League; eventId: string } | null {
  const parsed = parsePrefixedId(id);
  if (!parsed) return null;
  return { league: parsed.league, eventId: parsed.espnId };
}

export function parseTeamId(
  id: string
): { league: League; espnTeamId: string } | null {
  const parsed = parsePrefixedId(id);
  if (!parsed) return null;
  return { league: parsed.league, espnTeamId: parsed.espnId };
}
