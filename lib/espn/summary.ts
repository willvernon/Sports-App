import type {
  Game,
  GameCompareStatKind,
  GameCompareStatRow,
  GameDetailResponse,
  GameSituation,
  GameStatus,
  League,
  PlayerStatAthlete,
  PlayerStatCategory,
  PlayerStatLine,
  Team,
  TeamPlayerStats,
} from "@/lib/types";
import { gameId, teamId } from "./ids";
import { mapPossession, mapStatus } from "./transform";

type EspnStat = {
  name?: string;
  abbreviation?: string;
  label?: string;
  displayValue?: string;
  value?: number | string;
};

type EspnBoxTeam = {
  homeAway?: "home" | "away";
  team?: {
    id?: string;
    abbreviation?: string;
    displayName?: string;
    logo?: string;
    color?: string;
  };
  statistics?: EspnStat[];
};

type EspnPlayerGroup = {
  team?: {
    id?: string;
    abbreviation?: string;
    displayName?: string;
    logo?: string;
    color?: string;
  };
  statistics?: Array<{
    name?: string;
    displayName?: string;
    labels?: string[];
    descriptions?: string[];
    totals?: string[];
    athletes?: Array<{
      athlete?: {
        id?: string;
        displayName?: string;
        shortName?: string;
        headshot?: { href?: string } | string;
        position?: { abbreviation?: string } | string;
        jersey?: string;
      };
      stats?: string[];
    }>;
  }>;
};

const FOOTBALL_COMPARE: Array<{
  keys: string[];
  label: string;
  kind: GameCompareStatKind;
}> = [
  { keys: ["totalYards"], label: "Total yards", kind: "number" },
  { keys: ["netPassingYards", "passingYards"], label: "Passing yards", kind: "number" },
  { keys: ["rushingYards"], label: "Rushing yards", kind: "number" },
  { keys: ["firstDowns"], label: "1st downs", kind: "number" },
  { keys: ["thirdDownEff"], label: "3rd down", kind: "ratio" },
  { keys: ["turnovers"], label: "Turnovers", kind: "number" },
  { keys: ["possessionTime", "possession"], label: "Possession", kind: "time" },
  { keys: ["totalPenaltiesYards"], label: "Penalties", kind: "text" },
  { keys: ["sacksYardsLost", "sacks"], label: "Sacks", kind: "text" },
  { keys: ["redZoneAttempts"], label: "Red zone", kind: "ratio" },
];

const BASKETBALL_COMPARE: Array<{
  keys: string[];
  label: string;
  kind: GameCompareStatKind;
}> = [
  { keys: ["fieldGoalsMade-fieldGoalsAttempted", "fieldGoals"], label: "FG", kind: "ratio" },
  { keys: ["threePointFieldGoalsMade-threePointFieldGoalsAttempted", "threePointFieldGoals"], label: "3PT", kind: "ratio" },
  { keys: ["freeThrowsMade-freeThrowsAttempted", "freeThrows"], label: "FT", kind: "ratio" },
  { keys: ["totalRebounds", "rebounds"], label: "Rebounds", kind: "number" },
  { keys: ["assists"], label: "Assists", kind: "number" },
  { keys: ["steals"], label: "Steals", kind: "number" },
  { keys: ["blocks"], label: "Blocks", kind: "number" },
  { keys: ["turnovers"], label: "Turnovers", kind: "number" },
  { keys: ["totalTurnovers"], label: "Turnovers", kind: "number" },
  { keys: ["pointsInPaint"], label: "Pts in paint", kind: "number" },
  { keys: ["fastBreakPoints"], label: "Fast-break pts", kind: "number" },
];

function formatPeriod(league: League, period?: number): string | undefined {
  if (!period || period <= 0) return undefined;
  if (period <= 4) return `Q${period}`;
  return period === 5 ? "OT" : `OT${period - 4}`;
}

function parseNumericDisplay(display: string | undefined): number | undefined {
  if (!display) return undefined;
  // "7-14" → efficiency ratio; "33:49" → seconds; plain number.
  if (display.includes(":")) {
    const [m, s] = display.split(":").map(Number);
    if (Number.isFinite(m) && Number.isFinite(s)) return m * 60 + s;
  }
  if (display.includes("-") && !display.startsWith("-")) {
    const [made, att] = display.split("-").map((p) => Number(p));
    if (Number.isFinite(made) && Number.isFinite(att) && att > 0) {
      return made / att;
    }
  }
  if (display.includes("/")) {
    const [made, att] = display.split("/").map((p) => Number(p));
    if (Number.isFinite(made) && Number.isFinite(att) && att > 0) {
      return made / att;
    }
  }
  const n = Number(display.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function pickStat(
  stats: EspnStat[] | undefined,
  keys: string[]
): EspnStat | undefined {
  if (!stats?.length) return undefined;
  for (const key of keys) {
    const hit = stats.find(
      (s) =>
        s.name === key ||
        s.abbreviation === key ||
        s.label?.toLowerCase() === key.toLowerCase()
    );
    if (hit) return hit;
  }
  return undefined;
}

function buildCompareRows(
  league: League,
  awayStats: EspnStat[] | undefined,
  homeStats: EspnStat[] | undefined
): GameCompareStatRow[] {
  const catalog =
    league === "NBA" || league === "CBB" ? BASKETBALL_COMPARE : FOOTBALL_COMPARE;

  const rows: GameCompareStatRow[] = [];
  const seen = new Set<string>();

  for (const entry of catalog) {
    if (seen.has(entry.label)) continue;
    const left = pickStat(awayStats, entry.keys);
    const right = pickStat(homeStats, entry.keys);
    if (!left && !right) continue;
    seen.add(entry.label);
    const leftDisplay = left?.displayValue ?? "—";
    const rightDisplay = right?.displayValue ?? "—";
    rows.push({
      key: entry.keys[0],
      label: entry.label,
      leftDisplay,
      rightDisplay,
      leftValue: parseNumericDisplay(left?.displayValue),
      rightValue: parseNumericDisplay(right?.displayValue),
      kind: entry.kind,
    });
  }
  return rows;
}

function headshotUrl(
  headshot: { href?: string } | string | undefined
): string | undefined {
  if (!headshot) return undefined;
  if (typeof headshot === "string") return headshot;
  return headshot.href;
}

function positionAbbr(
  position: { abbreviation?: string } | string | undefined
): string {
  if (!position) return "";
  if (typeof position === "string") return position;
  return position.abbreviation ?? "";
}

function mapPlayerStats(
  groups: EspnPlayerGroup[] | undefined,
  homeEspnId: string | undefined,
  awayEspnId: string | undefined
): TeamPlayerStats[] | undefined {
  if (!groups?.length) return undefined;

  const mapped: TeamPlayerStats[] = [];

  for (const group of groups) {
    const teamEspnId = group.team?.id;
    let homeAway: "home" | "away" = "home";
    if (teamEspnId && awayEspnId && teamEspnId === awayEspnId) {
      homeAway = "away";
    } else if (teamEspnId && homeEspnId && teamEspnId === homeEspnId) {
      homeAway = "home";
    } else if (mapped.length === 0) {
      // First group is often away on ESPN; fall back by order.
      homeAway = "away";
    }

    const categories: PlayerStatCategory[] = [];
    for (const cat of group.statistics ?? []) {
      const athletes: PlayerStatLine[] = (cat.athletes ?? [])
        .map((row) => {
          const a = row.athlete;
          if (!a?.id && !a?.displayName) return null;
          const athlete: PlayerStatAthlete = {
            id: a.id ?? a.displayName ?? "unknown",
            displayName: a.displayName ?? "Unknown",
            shortName: a.shortName ?? a.displayName ?? "Unknown",
            headshot: headshotUrl(a.headshot),
            position: positionAbbr(a.position),
            jersey: a.jersey,
          };
          return {
            athlete,
            stats: row.stats ?? [],
          } satisfies PlayerStatLine;
        })
        .filter((x): x is PlayerStatLine => x != null);

      if (!athletes.length && !(cat.labels?.length)) continue;

      categories.push({
        name: cat.name ?? "stats",
        displayName: cat.displayName ?? cat.name ?? "Stats",
        labels: cat.labels ?? [],
        descriptions: cat.descriptions,
        athletes,
        totals: cat.totals,
      });
    }

    mapped.push({
      teamId: teamEspnId ?? homeAway,
      teamAbbreviation: group.team?.abbreviation ?? "TEAM",
      teamName: group.team?.displayName ?? "Team",
      teamLogo: group.team?.logo,
      teamColor: group.team?.color,
      homeAway,
      categories,
    });
  }

  // Prefer away then home ordering for the UI.
  mapped.sort((a, b) => {
    if (a.homeAway === b.homeAway) return 0;
    return a.homeAway === "away" ? -1 : 1;
  });

  return mapped;
}

function mapSituation(
  competition: {
    situation?: {
      downDistanceText?: string;
      possessionText?: string;
      possession?: string;
      down?: number;
      distance?: number;
      yardLine?: number;
      isRedZone?: boolean;
      lastPlay?: { text?: string };
    };
    competitors?: Array<{
      id?: string;
      homeAway?: string;
      team?: { id?: string };
    }>;
  } | undefined,
  status: GameStatus
): GameSituation | undefined {
  if (!competition?.situation || status === "scheduled") return undefined;
  const sit = competition.situation;
  const home = competition.competitors?.find((c) => c.homeAway === "home");
  const away = competition.competitors?.find((c) => c.homeAway === "away");
  const side = mapPossession(
    sit.possession,
    home?.team?.id,
    away?.team?.id,
    home?.id,
    away?.id
  );

  return {
    downDistanceText: sit.downDistanceText,
    possessionText: sit.possessionText ?? sit.lastPlay?.text,
    yardLine: typeof sit.yardLine === "number" ? sit.yardLine : undefined,
    possessionTeamSide: side,
  };
}

function parseAmericanOdds(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return undefined;
  const cleaned = raw.replace(/[^0-9+-]/g, "");
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function parseLine(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return undefined;
  const cleaned = raw.replace(/[ouOU]/g, "").replace(/[^0-9.+-]/g, "");
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Rebuild a Game card from an ESPN summary when the event isn't on the
 * recent scoreboard (historical finals, deep links, etc.).
 */
export function transformSummaryToGame(
  summary: unknown,
  league: League
): Game | null {
  const s = (summary ?? {}) as {
    header?: {
      id?: string;
      competitions?: Array<{
        id?: string;
        date?: string;
        status?: {
          type?: {
            state?: string;
            name?: string;
            description?: string;
            completed?: boolean;
          };
          period?: number;
          displayClock?: string;
        };
        competitors?: Array<{
          id?: string;
          homeAway?: "home" | "away";
          score?: string | number;
          records?: Array<{ type?: string; summary?: string }>;
          team?: {
            id?: string;
            abbreviation?: string;
            displayName?: string;
            shortDisplayName?: string;
            logo?: string;
            logos?: Array<{ href?: string }>;
            color?: string;
            alternateColor?: string;
          };
        }>;
        broadcasts?: Array<{
          names?: string[];
          media?: { shortName?: string };
        }>;
        venue?: { fullName?: string; address?: { city?: string } };
      }>;
    };
    pickcenter?: Array<{
      spread?: number;
      overUnder?: number;
      moneyline?: {
        home?: { close?: { odds?: string } };
        away?: { close?: { odds?: string } };
      };
      pointSpread?: { home?: { close?: { line?: string } } };
      total?: { over?: { close?: { line?: string } } };
    }>;
    gameInfo?: {
      venue?: { fullName?: string; address?: { city?: string }; indoor?: boolean };
    };
  };

  const competition = s.header?.competitions?.[0];
  const eventId = s.header?.id ?? competition?.id;
  if (!competition || !eventId) return null;

  const homeRaw = competition.competitors?.find((c) => c.homeAway === "home");
  const awayRaw = competition.competitors?.find((c) => c.homeAway === "away");
  if (!homeRaw?.team?.id || !awayRaw?.team?.id) return null;

  const stamp = new Date().toISOString();
  const mapTeam = (
    side: NonNullable<typeof homeRaw>
  ): Team => {
    const t = side.team!;
    return {
      id: teamId(league, t.id!),
      espn_id: t.id!,
      league,
      name: t.displayName ?? t.abbreviation ?? "Team",
      abbreviation: t.abbreviation ?? "TEAM",
      display_name: t.shortDisplayName || t.displayName || t.abbreviation || "Team",
      logo_url: t.logo ?? t.logos?.[0]?.href,
      color: t.color,
      alternate_color: t.alternateColor,
      created_at: stamp,
      updated_at: stamp,
    };
  };

  const home = mapTeam(homeRaw);
  const away = mapTeam(awayRaw);
  const status = mapStatus(competition.status ?? {});
  const period = competition.status?.period;
  const pick = s.pickcenter?.[0];

  const broadcastNames: string[] = [];
  for (const b of competition.broadcasts ?? []) {
    if (b.media?.shortName) broadcastNames.push(b.media.shortName);
    for (const n of b.names ?? []) broadcastNames.push(n);
  }

  const venue = competition.venue ?? s.gameInfo?.venue;
  const recordOf = (c: typeof homeRaw) =>
    c.records?.find((r) => r.type === "total")?.summary ??
    c.records?.[0]?.summary;

  return {
    id: gameId(league, eventId),
    espn_id: eventId,
    league,
    home_team_id: home.id,
    away_team_id: away.id,
    home_team: home,
    away_team: away,
    scheduled_date: competition.date ?? stamp,
    status,
    home_score:
      homeRaw.score !== undefined && homeRaw.score !== ""
        ? parseInt(String(homeRaw.score), 10)
        : undefined,
    away_score:
      awayRaw.score !== undefined && awayRaw.score !== ""
        ? parseInt(String(awayRaw.score), 10)
        : undefined,
    period:
      period && period > 0
        ? period <= 4
          ? `Q${period}`
          : period === 5
            ? "OT"
            : `OT${period - 4}`
        : undefined,
    clock: competition.status?.displayClock,
    venue_name: venue?.fullName,
    venue_city: venue?.address?.city,
    broadcast: broadcastNames.length
      ? Array.from(new Set(broadcastNames)).join(", ")
      : undefined,
    odds_home_ml: parseAmericanOdds(pick?.moneyline?.home?.close?.odds),
    odds_away_ml: parseAmericanOdds(pick?.moneyline?.away?.close?.odds),
    odds_spread:
      parseLine(pick?.pointSpread?.home?.close?.line) ??
      (typeof pick?.spread === "number" ? pick.spread : undefined),
    odds_total:
      parseLine(pick?.total?.over?.close?.line) ??
      (typeof pick?.overUnder === "number" ? pick.overUnder : undefined),
    home_record: recordOf(homeRaw),
    away_record: recordOf(awayRaw),
    created_at: stamp,
    updated_at: stamp,
  };
}

/**
 * Build GameDetailResponse from an ESPN summary payload + the list card Game.
 */
export function transformSummaryToDetail(
  summary: unknown,
  game: Game
): GameDetailResponse {
  const s = (summary ?? {}) as {
    header?: {
      competitions?: Array<{
        status?: {
          type?: {
            state?: string;
            name?: string;
            description?: string;
            completed?: boolean;
          };
          period?: number;
          displayClock?: string;
        };
        situation?: GameSituation & {
          possession?: string;
          down?: number;
          distance?: number;
          lastPlay?: { text?: string };
        };
        competitors?: Array<{
          id?: string;
          homeAway?: string;
          team?: { id?: string };
        }>;
      }>;
    };
    boxscore?: {
      teams?: EspnBoxTeam[];
      players?: EspnPlayerGroup[];
    };
  };

  const competition = s.header?.competitions?.[0];
  const status: GameStatus = competition?.status
    ? mapStatus(competition.status)
    : game.status;

  const boxTeams = s.boxscore?.teams ?? [];
  const homeBox =
    boxTeams.find((t) => t.homeAway === "home") ??
    boxTeams.find(
      (t) => t.team?.id && t.team.id === game.home_team?.espn_id
    );
  const awayBox =
    boxTeams.find((t) => t.homeAway === "away") ??
    boxTeams.find(
      (t) => t.team?.id && t.team.id === game.away_team?.espn_id
    );

  const compareStats = buildCompareRows(
    game.league,
    awayBox?.statistics,
    homeBox?.statistics
  );

  const playerStats = mapPlayerStats(
    s.boxscore?.players,
    game.home_team?.espn_id,
    game.away_team?.espn_id
  );

  const statsAvailable =
    compareStats.length > 0 || Boolean(playerStats?.some((p) => p.categories.length));

  const possession = mapPossession(
    competition?.situation?.possession,
    game.home_team?.espn_id,
    game.away_team?.espn_id,
    competition?.competitors?.find((c) => c.homeAway === "home")?.id,
    competition?.competitors?.find((c) => c.homeAway === "away")?.id
  );

  return {
    gameId: game.id,
    league: game.league,
    header: {
      status,
      period:
        formatPeriod(game.league, competition?.status?.period) ?? game.period,
      clock: competition?.status?.displayClock ?? game.clock,
      possession: possession ?? game.possession,
      situation: mapSituation(competition, status),
    },
    compareStats,
    playerStats,
    statsAvailable,
    fetchedAt: new Date().toISOString(),
  };
}
