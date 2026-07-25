import type { LeagueConfig, LeagueId } from "./types";

/**
 * The single source of truth for league coverage.
 *
 * Adding a league is a one-entry change here: every screen (feed, scores,
 * search, video, onboarding) reads from this registry rather than hardcoding
 * league lists.
 */
export const LEAGUES: Record<LeagueId, LeagueConfig> = {
  nfl: {
    id: "nfl",
    label: "NFL",
    name: "National Football League",
    sport: "football",
    shape: "match",
    espnPath: "football/nfl",
    oddsKey: "americanfootball_nfl",
    accent: "#d50a0a",
    videoTerms: ["NFL"],
    hasSpread: true,
    periodLabel: "Q",
    regularPeriods: 4,
  },
  nba: {
    id: "nba",
    label: "NBA",
    name: "National Basketball Association",
    sport: "basketball",
    shape: "match",
    espnPath: "basketball/nba",
    oddsKey: "basketball_nba",
    accent: "#c8102e",
    videoTerms: ["NBA"],
    hasSpread: true,
    periodLabel: "Q",
    regularPeriods: 4,
  },
  wnba: {
    id: "wnba",
    label: "WNBA",
    name: "Women's National Basketball Association",
    sport: "basketball",
    shape: "match",
    espnPath: "basketball/wnba",
    oddsKey: "basketball_wnba",
    accent: "#f26722",
    videoTerms: ["WNBA"],
    hasSpread: true,
    periodLabel: "Q",
    regularPeriods: 4,
  },
  mlb: {
    id: "mlb",
    label: "MLB",
    name: "Major League Baseball",
    sport: "baseball",
    shape: "match",
    espnPath: "baseball/mlb",
    oddsKey: "baseball_mlb",
    accent: "#002d72",
    videoTerms: ["MLB"],
    hasSpread: true,
    periodLabel: "Inn",
    regularPeriods: 9,
  },
  nhl: {
    id: "nhl",
    label: "NHL",
    name: "National Hockey League",
    sport: "hockey",
    shape: "match",
    espnPath: "hockey/nhl",
    oddsKey: "icehockey_nhl",
    accent: "#111111",
    videoTerms: ["NHL"],
    hasSpread: true,
    periodLabel: "P",
    regularPeriods: 3,
  },
  ncaaf: {
    id: "ncaaf",
    label: "NCAAF",
    name: "NCAA Football",
    sport: "football",
    shape: "match",
    espnPath: "football/college-football",
    oddsKey: "americanfootball_ncaaf",
    accent: "#7b1113",
    videoTerms: ["college football"],
    hasSpread: true,
    periodLabel: "Q",
    regularPeriods: 4,
  },
  ncaab: {
    id: "ncaab",
    label: "NCAAB",
    name: "NCAA Men's Basketball",
    sport: "basketball",
    shape: "match",
    espnPath: "basketball/mens-college-basketball",
    oddsKey: "basketball_ncaab",
    accent: "#f47321",
    videoTerms: ["college basketball"],
    hasSpread: true,
    periodLabel: "H",
    regularPeriods: 2,
  },
  pga: {
    id: "pga",
    label: "PGA",
    name: "PGA Tour",
    sport: "golf",
    shape: "field",
    espnPath: "golf/pga",
    accent: "#046a38",
    videoTerms: ["PGA Tour", "golf"],
    hasSpread: false,
    periodLabel: "R",
    regularPeriods: 4,
  },
  epl: {
    id: "epl",
    label: "EPL",
    name: "English Premier League",
    sport: "soccer",
    shape: "match",
    espnPath: "soccer/eng.1",
    oddsKey: "soccer_epl",
    accent: "#3d195b",
    videoTerms: ["Premier League"],
    hasSpread: false,
    periodLabel: "H",
    regularPeriods: 2,
  },
  ucl: {
    id: "ucl",
    label: "UCL",
    name: "UEFA Champions League",
    sport: "soccer",
    shape: "match",
    espnPath: "soccer/uefa.champions",
    oddsKey: "soccer_uefa_champs_league",
    accent: "#0a1a5c",
    videoTerms: ["Champions League"],
    hasSpread: false,
    periodLabel: "H",
    regularPeriods: 2,
  },
  mls: {
    id: "mls",
    label: "MLS",
    name: "Major League Soccer",
    sport: "soccer",
    shape: "match",
    espnPath: "soccer/usa.1",
    oddsKey: "soccer_usa_mls",
    accent: "#c2073d",
    videoTerms: ["MLS"],
    hasSpread: false,
    periodLabel: "H",
    regularPeriods: 2,
  },
};

/** Display order used by chips, onboarding and the scores tab. */
export const LEAGUE_ORDER: LeagueId[] = [
  "nfl",
  "nba",
  "wnba",
  "mlb",
  "nhl",
  "ncaaf",
  "ncaab",
  "pga",
  "epl",
  "ucl",
  "mls",
];

export const ALL_LEAGUES: LeagueConfig[] = LEAGUE_ORDER.map((id) => LEAGUES[id]);

export function getLeague(id: string): LeagueConfig | undefined {
  return LEAGUES[id as LeagueId];
}

export function isLeagueId(value: string): value is LeagueId {
  return value in LEAGUES;
}

/** Leagues grouped by sport, for the onboarding / preferences picker. */
export const LEAGUES_BY_SPORT: { sport: string; leagues: LeagueConfig[] }[] = [
  { sport: "Football", leagues: [LEAGUES.nfl, LEAGUES.ncaaf] },
  { sport: "Basketball", leagues: [LEAGUES.nba, LEAGUES.wnba, LEAGUES.ncaab] },
  { sport: "Baseball", leagues: [LEAGUES.mlb] },
  { sport: "Hockey", leagues: [LEAGUES.nhl] },
  { sport: "Golf", leagues: [LEAGUES.pga] },
  { sport: "Soccer", leagues: [LEAGUES.epl, LEAGUES.ucl, LEAGUES.mls] },
];

export const DEFAULT_LEAGUES: LeagueId[] = ["nfl", "nba", "mlb", "nhl"];
