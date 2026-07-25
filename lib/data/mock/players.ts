import type {
  PlayerPerformance,
  PlayerProfile,
  PlayerStatCategory,
  Team,
  TeamPlayerStats,
  League,
} from "@/lib/types";

const TEAM_META: Record<
  string,
  { abbr: string; league: League; espnId: string }
> = {
  "nfl-kc": { abbr: "KC", league: "NFL", espnId: "12" },
  "nfl-buf": { abbr: "BUF", league: "NFL", espnId: "2" },
  "nfl-sf": { abbr: "SF", league: "NFL", espnId: "25" },
  "nfl-det": { abbr: "DET", league: "NFL", espnId: "8" },
  "nfl-phi": { abbr: "PHI", league: "NFL", espnId: "21" },
  "nfl-dal": { abbr: "DAL", league: "NFL", espnId: "6" },
  "nfl-bal": { abbr: "BAL", league: "NFL", espnId: "33" },
  "nfl-cin": { abbr: "CIN", league: "NFL", espnId: "4" },
  "nba-bos": { abbr: "BOS", league: "NBA", espnId: "2" },
  "nba-nyk": { abbr: "NYK", league: "NBA", espnId: "18" },
  "nba-lal": { abbr: "LAL", league: "NBA", espnId: "13" },
  "nba-den": { abbr: "DEN", league: "NBA", espnId: "7" },
  "nba-gsw": { abbr: "GSW", league: "NBA", espnId: "9" },
  "nba-mia": { abbr: "MIA", league: "NBA", espnId: "14" },
};

function logoFor(teamId: string): string {
  const m = TEAM_META[teamId];
  const sport = m?.league === "NBA" ? "nba" : "nfl";
  return `https://a.espncdn.com/i/teamlogos/${sport}/500/${m?.espnId ?? "1"}.png`;
}

function profile(
  partial: Omit<PlayerProfile, "teamLogo" | "teamAbbr"> & { teamId: string }
): PlayerProfile {
  const m = TEAM_META[partial.teamId];
  return {
    ...partial,
    teamAbbr: m?.abbr ?? "TBD",
    teamLogo: logoFor(partial.teamId),
  };
}

/** Canonical player catalog — ids align with FantasyBin (fp-*) plus extras */
export const MOCK_PLAYERS: PlayerProfile[] = [
  profile({
    id: "fp-1",
    name: "Patrick Mahomes",
    shortName: "P. Mahomes",
    position: "QB",
    league: "NFL",
    teamId: "nfl-kc",
    jersey: "15",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Pass Yds", value: "3,842" },
        { label: "TD", value: "28" },
        { label: "INT", value: "9" },
        { label: "Rating", value: "98.4" },
      ],
    },
  }),
  profile({
    id: "fp-2",
    name: "Jahmyr Gibbs",
    shortName: "J. Gibbs",
    position: "RB",
    league: "NFL",
    teamId: "nfl-det",
    jersey: "0",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Rush Yds", value: "1,186" },
        { label: "Rush TD", value: "12" },
        { label: "Rec", value: "48" },
        { label: "YPC", value: "5.1" },
      ],
    },
  }),
  profile({
    id: "fp-3",
    name: "Amon-Ra St. Brown",
    shortName: "A. St. Brown",
    position: "WR",
    league: "NFL",
    teamId: "nfl-det",
    jersey: "14",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Rec", value: "92" },
        { label: "Rec Yds", value: "1,104" },
        { label: "TD", value: "9" },
        { label: "Y/R", value: "12.0" },
      ],
    },
  }),
  profile({
    id: "fp-4",
    name: "CeeDee Lamb",
    shortName: "C. Lamb",
    position: "WR",
    league: "NFL",
    teamId: "nfl-dal",
    jersey: "88",
    seasonStats: {
      gamesPlayed: 13,
      metrics: [
        { label: "Rec", value: "86" },
        { label: "Rec Yds", value: "1,072" },
        { label: "TD", value: "8" },
        { label: "Y/R", value: "12.5" },
      ],
    },
  }),
  profile({
    id: "fp-5",
    name: "Travis Kelce",
    shortName: "T. Kelce",
    position: "TE",
    league: "NFL",
    teamId: "nfl-kc",
    jersey: "87",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Rec", value: "78" },
        { label: "Rec Yds", value: "824" },
        { label: "TD", value: "5" },
        { label: "Y/R", value: "10.6" },
      ],
    },
  }),
  profile({
    id: "fp-6",
    name: "Jalen Hurts",
    shortName: "J. Hurts",
    position: "QB",
    league: "NFL",
    teamId: "nfl-phi",
    jersey: "1",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Pass Yds", value: "3,210" },
        { label: "Pass TD", value: "18" },
        { label: "Rush TD", value: "12" },
        { label: "Rating", value: "96.1" },
      ],
    },
  }),
  profile({
    id: "fp-7",
    name: "Lamar Jackson",
    shortName: "L. Jackson",
    position: "QB",
    league: "NFL",
    teamId: "nfl-bal",
    jersey: "8",
    seasonStats: {
      gamesPlayed: 13,
      metrics: [
        { label: "Pass Yds", value: "3,456" },
        { label: "Pass TD", value: "32" },
        { label: "Rush Yds", value: "812" },
        { label: "Rating", value: "112.4" },
      ],
    },
  }),
  profile({
    id: "fp-8",
    name: "Saquon Barkley",
    shortName: "S. Barkley",
    position: "RB",
    league: "NFL",
    teamId: "nfl-phi",
    jersey: "26",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Rush Yds", value: "1,642" },
        { label: "Rush TD", value: "11" },
        { label: "Rec", value: "32" },
        { label: "YPC", value: "5.8" },
      ],
    },
  }),
  profile({
    id: "nba-1",
    name: "Jayson Tatum",
    shortName: "J. Tatum",
    position: "SF",
    league: "NBA",
    teamId: "nba-bos",
    jersey: "0",
    seasonStats: {
      gamesPlayed: 62,
      metrics: [
        { label: "PPG", value: "27.1" },
        { label: "RPG", value: "8.4" },
        { label: "APG", value: "5.2" },
        { label: "FG%", value: "46.8" },
      ],
    },
  }),
  profile({
    id: "nba-2",
    name: "Jalen Brunson",
    shortName: "J. Brunson",
    position: "PG",
    league: "NBA",
    teamId: "nba-nyk",
    jersey: "11",
    seasonStats: {
      gamesPlayed: 64,
      metrics: [
        { label: "PPG", value: "26.8" },
        { label: "RPG", value: "3.6" },
        { label: "APG", value: "7.1" },
        { label: "FG%", value: "48.1" },
      ],
    },
  }),
  profile({
    id: "nba-3",
    name: "LeBron James",
    shortName: "L. James",
    position: "SF",
    league: "NBA",
    teamId: "nba-lal",
    jersey: "23",
    seasonStats: {
      gamesPlayed: 58,
      metrics: [
        { label: "PPG", value: "24.6" },
        { label: "RPG", value: "7.8" },
        { label: "APG", value: "8.4" },
        { label: "FG%", value: "51.2" },
      ],
    },
  }),
  profile({
    id: "nba-4",
    name: "Nikola Jokic",
    shortName: "N. Jokic",
    position: "C",
    league: "NBA",
    teamId: "nba-den",
    jersey: "15",
    seasonStats: {
      gamesPlayed: 66,
      metrics: [
        { label: "PPG", value: "29.2" },
        { label: "RPG", value: "12.8" },
        { label: "APG", value: "10.1" },
        { label: "FG%", value: "57.4" },
      ],
    },
  }),
  profile({
    id: "nba-5",
    name: "Stephen Curry",
    shortName: "S. Curry",
    position: "PG",
    league: "NBA",
    teamId: "nba-gsw",
    jersey: "30",
    seasonStats: {
      gamesPlayed: 60,
      metrics: [
        { label: "PPG", value: "25.4" },
        { label: "RPG", value: "4.6" },
        { label: "APG", value: "6.2" },
        { label: "3P%", value: "41.8" },
      ],
    },
  }),
  profile({
    id: "nba-6",
    name: "Bam Adebayo",
    shortName: "B. Adebayo",
    position: "C",
    league: "NBA",
    teamId: "nba-mia",
    jersey: "13",
    seasonStats: {
      gamesPlayed: 61,
      metrics: [
        { label: "PPG", value: "18.2" },
        { label: "RPG", value: "10.4" },
        { label: "APG", value: "4.1" },
        { label: "FG%", value: "52.1" },
      ],
    },
  }),
  profile({
    id: "fp-9",
    name: "Christian McCaffrey",
    shortName: "C. McCaffrey",
    position: "RB",
    league: "NFL",
    teamId: "nfl-sf",
    jersey: "23",
    seasonStats: {
      gamesPlayed: 10,
      metrics: [
        { label: "Rush Yds", value: "892" },
        { label: "Rush TD", value: "8" },
        { label: "Rec", value: "42" },
        { label: "YPC", value: "4.9" },
      ],
    },
  }),
  profile({
    id: "fp-10",
    name: "Josh Allen",
    shortName: "J. Allen",
    position: "QB",
    league: "NFL",
    teamId: "nfl-buf",
    jersey: "17",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Pass Yds", value: "3,620" },
        { label: "Pass TD", value: "26" },
        { label: "Rush TD", value: "10" },
        { label: "Rating", value: "101.2" },
      ],
    },
  }),
  profile({
    id: "fp-qb-det",
    name: "Jared Goff",
    shortName: "J. Goff",
    position: "QB",
    league: "NFL",
    teamId: "nfl-det",
    jersey: "16",
    seasonStats: {
      gamesPlayed: 14,
      metrics: [
        { label: "Pass Yds", value: "3,710" },
        { label: "TD", value: "28" },
        { label: "INT", value: "8" },
        { label: "Rating", value: "104.2" },
      ],
    },
  }),
  profile({
    id: "fp-qb-sf",
    name: "Brock Purdy",
    shortName: "B. Purdy",
    position: "QB",
    league: "NFL",
    teamId: "nfl-sf",
    jersey: "13",
    seasonStats: {
      gamesPlayed: 13,
      metrics: [
        { label: "Pass Yds", value: "3,540" },
        { label: "TD", value: "22" },
        { label: "INT", value: "10" },
        { label: "Rating", value: "97.8" },
      ],
    },
  }),
];

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(13, 0, 0, 0);
  return d.toISOString();
}

function perf(
  p: Omit<PlayerPerformance, "id"> & { id?: string }
): PlayerPerformance {
  return {
    id: p.id ?? `perf-${p.playerId}-${p.date.slice(0, 10)}`,
    ...p,
  };
}

export const MOCK_PERFORMANCES: PlayerPerformance[] = [
  // Mahomes
  perf({
    playerId: "fp-1",
    gameId: "game-y1",
    date: daysAgo(1),
    opponentAbbr: "BUF",
    homeAway: "home",
    teamScore: 27,
    oppScore: 24,
    won: true,
    primaryLine: "24/36, 287 YDS, 2 TD, 1 INT",
    fantasyPoints: 24.6,
    tags: ["TD", "CLUTCH"],
    stats: {
      CMP: "24",
      ATT: "36",
      YDS: 287,
      TD: 2,
      INT: 1,
      RAT: "98.2",
    },
  }),
  perf({
    playerId: "fp-1",
    date: daysAgo(8),
    opponentAbbr: "DEN",
    homeAway: "away",
    teamScore: 31,
    oppScore: 17,
    won: true,
    primaryLine: "28/35, 312 YDS, 3 TD",
    fantasyPoints: 28.4,
    tags: ["HOT", "TD"],
    stats: { CMP: "28", ATT: "35", YDS: 312, TD: 3, INT: 0, RAT: "132.1" },
  }),
  // Gibbs
  perf({
    playerId: "fp-2",
    gameId: "game-t1",
    date: daysAgo(0),
    opponentAbbr: "SF",
    homeAway: "away",
    teamScore: 14,
    oppScore: 17,
    won: false,
    primaryLine: "18 CAR, 94 YDS, 1 TD · 4 REC, 32 YDS",
    fantasyPoints: 18.4,
    tags: ["TD"],
    stats: {
      CAR: 18,
      RUSH_YDS: 94,
      RUSH_TD: 1,
      REC: 4,
      REC_YDS: 32,
      REC_TD: 0,
    },
  }),
  perf({
    playerId: "fp-2",
    date: daysAgo(7),
    opponentAbbr: "CHI",
    homeAway: "home",
    teamScore: 28,
    oppScore: 21,
    won: true,
    primaryLine: "22 CAR, 128 YDS, 2 TD",
    fantasyPoints: 26.8,
    tags: ["HOT", "TD"],
    stats: { CAR: 22, RUSH_YDS: 128, RUSH_TD: 2, REC: 2, REC_YDS: 18 },
  }),
  // St. Brown
  perf({
    playerId: "fp-3",
    gameId: "game-t1",
    date: daysAgo(0),
    opponentAbbr: "SF",
    homeAway: "away",
    teamScore: 14,
    oppScore: 17,
    won: false,
    primaryLine: "7 REC, 82 YDS, 1 TD",
    fantasyPoints: 14.2,
    tags: ["TD"],
    stats: { REC: 7, TGT: 10, REC_YDS: 82, REC_TD: 1 },
  }),
  perf({
    playerId: "fp-3",
    date: daysAgo(7),
    opponentAbbr: "CHI",
    homeAway: "home",
    teamScore: 28,
    oppScore: 21,
    won: true,
    primaryLine: "9 REC, 118 YDS, 1 TD",
    fantasyPoints: 20.8,
    tags: ["HOT", "TD"],
    stats: { REC: 9, TGT: 12, REC_YDS: 118, REC_TD: 1 },
  }),
  // Lamb
  perf({
    playerId: "fp-4",
    date: daysAgo(2),
    opponentAbbr: "NYG",
    homeAway: "home",
    teamScore: 20,
    oppScore: 17,
    won: true,
    primaryLine: "8 REC, 96 YDS",
    fantasyPoints: 13.6,
    tags: [],
    stats: { REC: 8, TGT: 11, REC_YDS: 96, REC_TD: 0 },
  }),
  // Kelce
  perf({
    playerId: "fp-5",
    gameId: "game-y1",
    date: daysAgo(1),
    opponentAbbr: "BUF",
    homeAway: "home",
    teamScore: 27,
    oppScore: 24,
    won: true,
    primaryLine: "6 REC, 58 YDS, 1 TD",
    fantasyPoints: 11.8,
    tags: ["TD"],
    stats: { REC: 6, TGT: 8, REC_YDS: 58, REC_TD: 1 },
  }),
  // Hurts
  perf({
    playerId: "fp-6",
    gameId: "game-y3",
    date: daysAgo(1),
    opponentAbbr: "DAL",
    homeAway: "home",
    teamScore: 31,
    oppScore: 17,
    won: true,
    primaryLine: "21/28, 245 YDS, 2 TD · 8 RUSH, 42 YDS, 1 TD",
    fantasyPoints: 28.1,
    tags: ["HOT", "TD"],
    stats: {
      CMP: "21",
      ATT: "28",
      YDS: 245,
      TD: 2,
      INT: 0,
      RUSH: 8,
      RUSH_YDS: 42,
      RUSH_TD: 1,
    },
  }),
  // Barkley
  perf({
    playerId: "fp-8",
    gameId: "game-y3",
    date: daysAgo(1),
    opponentAbbr: "DAL",
    homeAway: "home",
    teamScore: 31,
    oppScore: 17,
    won: true,
    primaryLine: "24 CAR, 146 YDS, 2 TD",
    fantasyPoints: 22.3,
    tags: ["HOT", "TD"],
    stats: { CAR: 24, RUSH_YDS: 146, RUSH_TD: 2, REC: 1, REC_YDS: 7 },
  }),
  // Allen
  perf({
    playerId: "fp-10",
    gameId: "game-y1",
    date: daysAgo(1),
    opponentAbbr: "KC",
    homeAway: "away",
    teamScore: 24,
    oppScore: 27,
    won: false,
    primaryLine: "26/39, 298 YDS, 2 TD, 1 INT",
    fantasyPoints: 22.1,
    tags: ["TD"],
    stats: { CMP: "26", ATT: "39", YDS: 298, TD: 2, INT: 1 },
  }),
  // Tatum
  perf({
    playerId: "nba-1",
    gameId: "game-y2",
    date: daysAgo(1),
    opponentAbbr: "NYK",
    homeAway: "home",
    teamScore: 112,
    oppScore: 108,
    won: true,
    primaryLine: "32 PTS, 9 REB, 6 AST",
    fantasyPoints: 48.2,
    tags: ["HOT"],
    stats: {
      PTS: 32,
      REB: 9,
      AST: 6,
      STL: 1,
      BLK: 1,
      "3PM": 4,
      FG: "11/22",
      MIN: "38",
    },
  }),
  perf({
    playerId: "nba-1",
    date: daysAgo(4),
    opponentAbbr: "MIA",
    homeAway: "away",
    teamScore: 108,
    oppScore: 101,
    won: true,
    primaryLine: "28 PTS, 11 REB, 5 AST",
    fantasyPoints: 46.0,
    tags: ["DOUBLE-DOUBLE"],
    stats: { PTS: 28, REB: 11, AST: 5, STL: 2, "3PM": 3, FG: "10/21", MIN: "36" },
  }),
  // Brunson
  perf({
    playerId: "nba-2",
    gameId: "game-y2",
    date: daysAgo(1),
    opponentAbbr: "BOS",
    homeAway: "away",
    teamScore: 108,
    oppScore: 112,
    won: false,
    primaryLine: "29 PTS, 8 AST, 3 REB",
    fantasyPoints: 42.1,
    tags: ["HOT"],
    stats: { PTS: 29, REB: 3, AST: 8, STL: 1, "3PM": 3, FG: "11/23", MIN: "39" },
  }),
  // LeBron
  perf({
    playerId: "nba-3",
    gameId: "game-t2",
    date: daysAgo(0),
    opponentAbbr: "DEN",
    homeAway: "home",
    teamScore: 68,
    oppScore: 72,
    won: false,
    primaryLine: "18 PTS, 6 REB, 7 AST",
    fantasyPoints: 32.4,
    tags: [],
    stats: { PTS: 18, REB: 6, AST: 7, STL: 1, "3PM": 1, FG: "7/14", MIN: "22" },
  }),
  // Jokic
  perf({
    playerId: "nba-4",
    gameId: "game-t2",
    date: daysAgo(0),
    opponentAbbr: "LAL",
    homeAway: "away",
    teamScore: 72,
    oppScore: 68,
    won: true,
    primaryLine: "22 PTS, 12 REB, 9 AST",
    fantasyPoints: 48.8,
    tags: ["DOUBLE-DOUBLE"],
    stats: { PTS: 22, REB: 12, AST: 9, STL: 2, "3PM": 2, FG: "9/15", MIN: "24" },
  }),
  // Curry
  perf({
    playerId: "nba-5",
    date: daysAgo(3),
    opponentAbbr: "PHX",
    homeAway: "home",
    teamScore: 118,
    oppScore: 110,
    won: true,
    primaryLine: "34 PTS, 6 AST, 5 3PM",
    fantasyPoints: 44.6,
    tags: ["HOT"],
    stats: { PTS: 34, REB: 4, AST: 6, "3PM": 5, FG: "12/24", MIN: "35" },
  }),
  // Bam
  perf({
    playerId: "nba-6",
    date: daysAgo(3),
    opponentAbbr: "ATL",
    homeAway: "away",
    teamScore: 104,
    oppScore: 98,
    won: true,
    primaryLine: "16 PTS, 14 REB, 4 AST",
    fantasyPoints: 36.2,
    tags: ["DOUBLE-DOUBLE"],
    stats: { PTS: 16, REB: 14, AST: 4, BLK: 2, FG: "7/12", MIN: "33" },
  }),
  // CMC
  perf({
    playerId: "fp-9",
    date: daysAgo(5),
    opponentAbbr: "SEA",
    homeAway: "home",
    teamScore: 24,
    oppScore: 20,
    won: true,
    primaryLine: "20 CAR, 102 YDS, 1 TD · 5 REC, 41 YDS",
    fantasyPoints: 21.3,
    tags: ["TD"],
    stats: { CAR: 20, RUSH_YDS: 102, RUSH_TD: 1, REC: 5, REC_YDS: 41 },
  }),
];

export function searchTeamsFromList(teams: Team[], q: string, league?: League): Team[] {
  const query = q.trim().toLowerCase();
  let list = teams;
  if (league) list = list.filter((t) => t.league === league);
  if (!query) return list;
  return list.filter(
    (t) =>
      t.name.toLowerCase().includes(query) ||
      t.display_name.toLowerCase().includes(query) ||
      t.abbreviation.toLowerCase().includes(query)
  );
}

export function searchPlayers(q: string, league?: League): PlayerProfile[] {
  const query = q.trim().toLowerCase();
  let list = MOCK_PLAYERS;
  if (league) list = list.filter((p) => p.league === league);
  if (!query) return list;
  return list.filter(
    (p) =>
      p.name.toLowerCase().includes(query) ||
      p.shortName.toLowerCase().includes(query) ||
      p.teamAbbr.toLowerCase().includes(query) ||
      p.position.toLowerCase().includes(query)
  );
}

export function getPlayerById(id: string): PlayerProfile | null {
  return MOCK_PLAYERS.find((p) => p.id === id) ?? null;
}

export function getPerformancesForPlayer(id: string): PlayerPerformance[] {
  return MOCK_PERFORMANCES.filter((p) => p.playerId === id).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

function athlete(
  id: string,
  displayName: string,
  shortName: string,
  position: string,
  jersey?: string
) {
  return { id, displayName, shortName, position, jersey };
}

/** Box score for game detail Stats tab — links to player catalog ids */
export function buildMockPlayerStats(
  gameId: string,
  homeTeam: Team,
  awayTeam: Team
): TeamPlayerStats[] | undefined {
  if (gameId === "game-t1") {
    // DET @ SF live
    const awayPassing: PlayerStatCategory = {
      name: "passing",
      displayName: "Passing",
      labels: ["C/ATT", "YDS", "TD", "INT"],
      athletes: [
        {
          athlete: athlete("fp-qb-det", "Jared Goff", "J. Goff", "QB", "16"),
          stats: ["18/27", "214", "1", "0"],
        },
      ],
    };
    const awayRushing: PlayerStatCategory = {
      name: "rushing",
      displayName: "Rushing",
      labels: ["CAR", "YDS", "AVG", "TD"],
      athletes: [
        {
          athlete: athlete("fp-2", "Jahmyr Gibbs", "J. Gibbs", "RB", "0"),
          stats: ["18", "94", "5.2", "1"],
        },
      ],
    };
    const awayReceiving: PlayerStatCategory = {
      name: "receiving",
      displayName: "Receiving",
      labels: ["REC", "YDS", "AVG", "TD"],
      athletes: [
        {
          athlete: athlete(
            "fp-3",
            "Amon-Ra St. Brown",
            "A. St. Brown",
            "WR",
            "14"
          ),
          stats: ["7", "82", "11.7", "1"],
        },
      ],
    };
    const homePassing: PlayerStatCategory = {
      name: "passing",
      displayName: "Passing",
      labels: ["C/ATT", "YDS", "TD", "INT"],
      athletes: [
        {
          athlete: athlete("fp-qb-sf", "Brock Purdy", "B. Purdy", "QB", "13"),
          stats: ["16/24", "189", "1", "1"],
        },
      ],
    };
    const homeRushing: PlayerStatCategory = {
      name: "rushing",
      displayName: "Rushing",
      labels: ["CAR", "YDS", "AVG", "TD"],
      athletes: [
        {
          athlete: athlete(
            "fp-9",
            "Christian McCaffrey",
            "C. McCaffrey",
            "RB",
            "23"
          ),
          stats: ["14", "68", "4.9", "1"],
        },
      ],
    };

    return [
      {
        teamId: awayTeam.id,
        teamAbbreviation: awayTeam.abbreviation,
        teamName: awayTeam.display_name,
        teamLogo: awayTeam.logo_url,
        teamColor: awayTeam.color,
        homeAway: "away",
        categories: [awayPassing, awayRushing, awayReceiving],
      },
      {
        teamId: homeTeam.id,
        teamAbbreviation: homeTeam.abbreviation,
        teamName: homeTeam.display_name,
        teamLogo: homeTeam.logo_url,
        teamColor: homeTeam.color,
        homeAway: "home",
        categories: [homePassing, homeRushing],
      },
    ];
  }

  if (gameId === "game-y1") {
    return [
      {
        teamId: awayTeam.id,
        teamAbbreviation: awayTeam.abbreviation,
        teamName: awayTeam.display_name,
        teamLogo: awayTeam.logo_url,
        teamColor: awayTeam.color,
        homeAway: "away",
        categories: [
          {
            name: "passing",
            displayName: "Passing",
            labels: ["C/ATT", "YDS", "TD", "INT"],
            athletes: [
              {
                athlete: athlete("fp-10", "Josh Allen", "J. Allen", "QB", "17"),
                stats: ["26/39", "298", "2", "1"],
              },
            ],
          },
        ],
      },
      {
        teamId: homeTeam.id,
        teamAbbreviation: homeTeam.abbreviation,
        teamName: homeTeam.display_name,
        teamLogo: homeTeam.logo_url,
        teamColor: homeTeam.color,
        homeAway: "home",
        categories: [
          {
            name: "passing",
            displayName: "Passing",
            labels: ["C/ATT", "YDS", "TD", "INT"],
            athletes: [
              {
                athlete: athlete(
                  "fp-1",
                  "Patrick Mahomes",
                  "P. Mahomes",
                  "QB",
                  "15"
                ),
                stats: ["24/36", "287", "2", "1"],
              },
            ],
          },
          {
            name: "receiving",
            displayName: "Receiving",
            labels: ["REC", "YDS", "AVG", "TD"],
            athletes: [
              {
                athlete: athlete("fp-5", "Travis Kelce", "T. Kelce", "TE", "87"),
                stats: ["6", "58", "9.7", "1"],
              },
            ],
          },
        ],
      },
    ];
  }

  if (gameId === "game-t2" || gameId === "game-y2") {
    const isLive = gameId === "game-t2";
    const awayId = isLive ? "nba-4" : "nba-2";
    const homeId = isLive ? "nba-3" : "nba-1";
    const awayName = isLive ? "Nikola Jokic" : "Jalen Brunson";
    const homeName = isLive ? "LeBron James" : "Jayson Tatum";
    const awayShort = isLive ? "N. Jokic" : "J. Brunson";
    const homeShort = isLive ? "L. James" : "J. Tatum";
    const awayStats = isLive
      ? ["22", "12", "9", "2", "24"]
      : ["29", "3", "8", "1", "39"];
    const homeStats = isLive
      ? ["18", "6", "7", "1", "22"]
      : ["32", "9", "6", "1", "38"];

    const labels = ["PTS", "REB", "AST", "STL", "MIN"];
    return [
      {
        teamId: awayTeam.id,
        teamAbbreviation: awayTeam.abbreviation,
        teamName: awayTeam.display_name,
        teamLogo: awayTeam.logo_url,
        teamColor: awayTeam.color,
        homeAway: "away",
        categories: [
          {
            name: "starters",
            displayName: "Starters",
            labels,
            athletes: [
              {
                athlete: athlete(
                  awayId,
                  awayName,
                  awayShort,
                  isLive ? "C" : "PG"
                ),
                stats: awayStats,
              },
            ],
          },
        ],
      },
      {
        teamId: homeTeam.id,
        teamAbbreviation: homeTeam.abbreviation,
        teamName: homeTeam.display_name,
        teamLogo: homeTeam.logo_url,
        teamColor: homeTeam.color,
        homeAway: "home",
        categories: [
          {
            name: "starters",
            displayName: "Starters",
            labels,
            athletes: [
              {
                athlete: athlete(
                  homeId,
                  homeName,
                  homeShort,
                  isLive ? "SF" : "SF"
                ),
                stats: homeStats,
              },
            ],
          },
        ],
      },
    ];
  }

  return undefined;
}
