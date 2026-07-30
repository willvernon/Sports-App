import { determineNFLGameType } from "@/lib/nfl/gameTypes";
import type {
  ESPNGame,
  ESPNScoreboard,
  Game,
  GameSpecialType,
  GameStatus,
  GameWeather,
  League,
  NFLGameType,
  Team,
} from "@/lib/types";
import { gameId, teamId } from "./ids";

const STREAMING_HINTS = [
  "amazon",
  "prime",
  "peacock",
  "netflix",
  "paramount",
  "espn+",
  "disney+",
  "apple",
  "youtube",
  "hulu",
  "fubo",
  "max",
];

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
  // ESPN totals arrive as "o49.5" / "u49.5"; spreads as "-6.5".
  const cleaned = raw.replace(/[ouOU]/g, "").replace(/[^0-9.+-]/g, "");
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function extractOdds(competition: ESPNGame["competitions"][0]): {
  homeMl?: number;
  awayMl?: number;
  spread?: number;
  total?: number;
} {
  const odds = competition.odds?.[0];
  if (!odds) return {};

  // Prefer nested moneyline / pointSpread / total (current ESPN shape).
  const nestedHome = parseAmericanOdds(odds.moneyline?.home?.close?.odds);
  const nestedAway = parseAmericanOdds(odds.moneyline?.away?.close?.odds);
  const nestedSpread = parseLine(odds.pointSpread?.home?.close?.line);
  const nestedTotal = parseLine(odds.total?.over?.close?.line);

  // Legacy flat fields still appear on some endpoints.
  const homeMl =
    nestedHome ?? parseAmericanOdds(odds.homeTeamOdds?.moneyLine);
  const awayMl =
    nestedAway ?? parseAmericanOdds(odds.awayTeamOdds?.moneyLine);
  const spread =
    nestedSpread ??
    (typeof odds.spread === "number" ? odds.spread : undefined);
  const total =
    nestedTotal ??
    (typeof odds.overUnder === "number" ? odds.overUnder : undefined);

  // ESPN sometimes emits absurd moneylines (e.g. -50000) for heavy favorites.
  // Cap so implied-prob math and the win-prob bar stay sane.
  const capMl = (n?: number) => {
    if (n === undefined) return undefined;
    if (n > 10000) return 10000;
    if (n < -10000) return -10000;
    return n;
  };

  return {
    homeMl: capMl(homeMl),
    awayMl: capMl(awayMl),
    spread,
    total,
  };
}

function recordSummary(
  competitor: ESPNGame["competitions"][0]["competitors"][0]
): string | undefined {
  // Current scoreboard uses `records`; older payloads used `record`.
  const records =
    competitor.records ??
    competitor.record?.map((r) => ({ type: "total", summary: r.summary }));

  if (!records?.length) return undefined;
  const overall =
    records.find((r) => r.type === "total" || r.type === "overall") ??
    records[0];
  return overall?.summary;
}

function mapSpecialType(
  league: League,
  event: ESPNGame,
  dayOfWeek: number
): GameSpecialType | undefined {
  if (league === "NFL") {
    const nflType: NFLGameType = determineNFLGameType(event, dayOfWeek);
    if (nflType === "regular") return undefined;
    return nflType as GameSpecialType;
  }

  const seasonType = event.season?.type;
  // ESPN: 3 = postseason for most sports
  if (seasonType === 3) {
    const name = (event.name ?? "").toLowerCase();
    if (
      name.includes("championship") ||
      name.includes("title") ||
      name.includes("final")
    ) {
      return "championship";
    }
    return "playoffs";
  }

  const name = (event.name ?? "").toLowerCase();
  if (name.includes("all-star") || name.includes("all star")) {
    return "all_star";
  }

  return undefined;
}

function formatPeriod(league: League, period?: number): string | undefined {
  if (!period || period <= 0) return undefined;
  const isFootball = league === "NFL" || league === "CFB";
  if (isFootball) {
    if (period <= 4) return `Q${period}`;
    return period === 5 ? "OT" : `OT${period - 4}`;
  }
  // NBA / CBB
  if (period <= 4) return `Q${period}`;
  return period === 5 ? "OT" : `OT${period - 4}`;
}

function mapWeather(
  competition: ESPNGame["competitions"][0]
): GameWeather | undefined {
  const venue = competition.venue;
  const raw = competition.weather;

  if (venue?.indoor) {
    return {
      temperature_f: 72,
      condition: "Indoor",
      icon: "indoor",
      is_indoor: true,
    };
  }

  if (!raw) return undefined;

  const temp =
    typeof raw.temperature === "number"
      ? raw.temperature
      : typeof raw.displayValue === "string"
        ? Number(String(raw.displayValue).replace(/[^\d.-]/g, ""))
        : undefined;

  const condition =
    (typeof raw.conditionId === "string" && raw.conditionId) ||
    (typeof raw.displayValue === "string" && raw.displayValue) ||
    "Clear";

  const lower = String(condition).toLowerCase();
  let icon: GameWeather["icon"] = "clear";
  if (lower.includes("snow")) icon = "snow";
  else if (lower.includes("rain") || lower.includes("shower")) icon = "rain";
  else if (lower.includes("fog")) icon = "fog";
  else if (lower.includes("wind")) icon = "wind";
  else if (lower.includes("cloud") || lower.includes("overcast"))
    icon = "cloudy";
  else if (lower.includes("partly")) icon = "partly_cloudy";

  return {
    temperature_f: Number.isFinite(temp as number) ? (temp as number) : 70,
    condition: String(condition),
    icon,
    wind_mph:
      typeof raw.highWindSpeed === "number" ? raw.highWindSpeed : undefined,
    is_indoor: false,
  };
}

function broadcastAndStreaming(competition: ESPNGame["competitions"][0]): {
  broadcast?: string;
  streaming?: string[];
} {
  const names = new Set<string>();
  for (const b of competition.broadcasts ?? []) {
    for (const n of b.names ?? []) {
      if (n) names.add(n);
    }
  }
  for (const g of competition.geoBroadcasts ?? []) {
    const n = g.media?.shortName;
    if (n) names.add(n);
  }

  const all = Array.from(names);
  if (!all.length) return {};

  const streaming: string[] = [];
  const linear: string[] = [];
  for (const name of all) {
    const lower = name.toLowerCase();
    if (STREAMING_HINTS.some((h) => lower.includes(h))) {
      streaming.push(name);
    } else {
      linear.push(name);
    }
  }

  return {
    broadcast: (linear.length ? linear : all).join(", "),
    streaming: streaming.length ? streaming : undefined,
  };
}

function mapTeam(
  league: League,
  competitor: ESPNGame["competitions"][0]["competitors"][0]
): Team {
  const t = competitor.team;
  const stamp = new Date().toISOString();
  return {
    id: teamId(league, t.id),
    espn_id: t.id,
    league,
    name: t.displayName,
    abbreviation: t.abbreviation,
    display_name: t.shortDisplayName || t.displayName,
    logo_url: t.logo,
    color: t.color,
    alternate_color: t.alternateColor,
    created_at: stamp,
    updated_at: stamp,
  };
}

export function mapStatus(status: {
  type?: {
    state?: string;
    name?: string;
    description?: string;
    completed?: boolean;
  };
  period?: number;
  displayClock?: string;
}): GameStatus {
  const state = status.type?.state?.toLowerCase().trim();
  const name = status.type?.name?.toUpperCase().trim();
  const description = status.type?.description?.toLowerCase().trim();

  if (name?.includes("POSTPON") || description?.includes("postpon")) {
    return "postponed";
  }
  if (name?.includes("CANCEL") || description?.includes("cancel")) {
    return "cancelled";
  }
  if (
    state === "post" ||
    status.type?.completed === true ||
    name?.includes("FINAL") ||
    description === "final"
  ) {
    return "final";
  }
  if (
    state === "in" ||
    name?.includes("IN_PROGRESS") ||
    name?.includes("HALFTIME") ||
    description?.includes("in progress") ||
    description?.includes("halftime")
  ) {
    return "live";
  }
  if (
    status.type?.completed === false &&
    (typeof status.period === "number" ? status.period > 0 : false) &&
    status.displayClock &&
    status.displayClock !== "0:00"
  ) {
    return "live";
  }
  if (
    state === "pre" ||
    name?.includes("SCHEDULED") ||
    description?.includes("scheduled")
  ) {
    return "scheduled";
  }
  return "scheduled";
}

export function mapPossession(
  possession: string | undefined,
  homeTeamId: string | undefined,
  awayTeamId: string | undefined,
  homeCompetitorId: string | undefined,
  awayCompetitorId: string | undefined
): "home" | "away" | undefined {
  if (!possession) return undefined;
  const normalized = possession.toLowerCase().trim();
  if (normalized === "home") return "home";
  if (normalized === "away") return "away";
  if (possession === homeTeamId || possession === homeCompetitorId) {
    return "home";
  }
  if (possession === awayTeamId || possession === awayCompetitorId) {
    return "away";
  }
  return undefined;
}

export function transformScoreboard(
  scoreboard: ESPNScoreboard,
  league: League
): Game[] {
  return (scoreboard.events ?? []).map((event) =>
    transformEvent(event, league)
  );
}

export function transformEvent(event: ESPNGame, league: League): Game {
  const competition = event.competitions[0];
  const homeTeam = competition.competitors.find((c) => c.homeAway === "home");
  const awayTeam = competition.competitors.find((c) => c.homeAway === "away");

  const status = mapStatus(competition.status);
  const possessionRaw = competition.situation?.possession;
  const homeEspnId = homeTeam?.team.id;
  const awayEspnId = awayTeam?.team.id;
  const possession = mapPossession(
    possessionRaw,
    homeEspnId,
    awayEspnId,
    homeTeam?.id,
    awayTeam?.id
  );

  const odds = extractOdds(competition);
  const media = broadcastAndStreaming(competition);
  const dayOfWeek = new Date(event.date).getUTCDay();
  const stamp = new Date().toISOString();

  const home = homeTeam ? mapTeam(league, homeTeam) : undefined;
  const away = awayTeam ? mapTeam(league, awayTeam) : undefined;

  const homeScore = homeTeam?.score;
  const awayScore = awayTeam?.score;

  return {
    id: gameId(league, event.id),
    espn_id: event.id,
    league,
    home_team_id: home?.id ?? "",
    away_team_id: away?.id ?? "",
    home_team: home,
    away_team: away,
    scheduled_date: competition.date || event.date,
    status,
    home_score:
      homeScore !== undefined && homeScore !== ""
        ? parseInt(String(homeScore), 10)
        : undefined,
    away_score:
      awayScore !== undefined && awayScore !== ""
        ? parseInt(String(awayScore), 10)
        : undefined,
    period: formatPeriod(league, competition.status.period),
    clock: competition.status.displayClock,
    possession,
    down: competition.situation?.down,
    distance: competition.situation?.distance,
    venue_name: competition.venue?.fullName,
    venue_city: competition.venue?.address?.city,
    broadcast: media.broadcast,
    streaming: media.streaming,
    odds_home_ml: odds.homeMl,
    odds_away_ml: odds.awayMl,
    odds_spread: odds.spread,
    odds_total: odds.total,
    home_record: homeTeam ? recordSummary(homeTeam) : undefined,
    away_record: awayTeam ? recordSummary(awayTeam) : undefined,
    weather: mapWeather(competition),
    special_type: mapSpecialType(league, event, dayOfWeek),
    created_at: stamp,
    updated_at: stamp,
  };
}

export function transformTeamsPayload(
  payload: {
    sports?: Array<{
      leagues?: Array<{
        teams?: Array<{
          team: {
            id: string;
            abbreviation: string;
            displayName: string;
            shortDisplayName?: string;
            name?: string;
            color?: string;
            alternateColor?: string;
            logos?: Array<{ href: string }>;
            isActive?: boolean;
          };
        }>;
      }>;
    }>;
  },
  league: League
): Team[] {
  const raw =
    payload.sports?.[0]?.leagues?.[0]?.teams?.map((t) => t.team) ?? [];
  const stamp = new Date().toISOString();
  return raw
    .filter((t) => t.isActive !== false)
    .map((t) => ({
      id: teamId(league, t.id),
      espn_id: t.id,
      league,
      name: t.displayName,
      abbreviation: t.abbreviation,
      display_name: t.shortDisplayName || t.displayName,
      logo_url: t.logos?.[0]?.href,
      color: t.color,
      alternate_color: t.alternateColor,
      created_at: stamp,
      updated_at: stamp,
    }));
}
