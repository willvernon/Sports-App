import type {
  FantasyPlayer,
  Game,
  GameCompareStatRow,
  GameDetailResponse,
  League,
  Team,
  UserBet,
} from "@/lib/types";
import { buildMockPlayerStats } from "@/lib/data/mock/players";

const now = new Date();

function atHour(daysOffset: number, hour: number, minute = 0): string {
  const d = new Date(now);
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function logoSport(league: Team["league"]): string {
  switch (league) {
    case "NBA":
      return "nba";
    case "NFL":
      return "nfl";
    case "CFB":
    case "CBB":
      return "ncaa";
  }
}

function team(
  id: string,
  espnId: string,
  league: Team["league"],
  name: string,
  abbr: string,
  color: string,
  alt?: string
): Team {
  const stamp = "2024-01-01T00:00:00.000Z";
  return {
    id,
    espn_id: espnId,
    league,
    name,
    abbreviation: abbr,
    display_name: name,
    logo_url: `https://a.espncdn.com/i/teamlogos/${logoSport(league)}/500/${espnId}.png`,
    color,
    alternate_color: alt,
    created_at: stamp,
    updated_at: stamp,
  };
}

export const MOCK_TEAMS: Team[] = [
  team("nfl-kc", "12", "NFL", "Kansas City Chiefs", "KC", "e31837", "ffb81c"),
  team("nfl-buf", "2", "NFL", "Buffalo Bills", "BUF", "00338d", "c60c30"),
  team("nfl-sf", "25", "NFL", "San Francisco 49ers", "SF", "aa0000", "b3995d"),
  team("nfl-det", "8", "NFL", "Detroit Lions", "DET", "0076b6", "b0b7bc"),
  team("nfl-phi", "21", "NFL", "Philadelphia Eagles", "PHI", "004c54", "a5acaf"),
  team("nfl-dal", "6", "NFL", "Dallas Cowboys", "DAL", "002244", "869397"),
  team("nfl-bal", "33", "NFL", "Baltimore Ravens", "BAL", "241773", "9e7c0c"),
  team("nfl-cin", "4", "NFL", "Cincinnati Bengals", "CIN", "fb4f14", "000000"),
  team("nba-bos", "2", "NBA", "Boston Celtics", "BOS", "008348", "ffffff"),
  team("nba-nyk", "18", "NBA", "New York Knicks", "NYK", "f58426", "006bb6"),
  team("nba-lal", "13", "NBA", "Los Angeles Lakers", "LAL", "552583", "fdb927"),
  team("nba-den", "7", "NBA", "Denver Nuggets", "DEN", "0e2240", "fec524"),
  team("nba-gsw", "9", "NBA", "Golden State Warriors", "GSW", "1d428a", "ffc72c"),
  team("nba-mia", "14", "NBA", "Miami Heat", "MIA", "98002e", "f9a01b"),
  // CFB
  team("cfb-ala", "333", "CFB", "Alabama Crimson Tide", "ALA", "9e1b32", "ffffff"),
  team("cfb-uga", "61", "CFB", "Georgia Bulldogs", "UGA", "ba0c2f", "000000"),
  team("cfb-osu", "194", "CFB", "Ohio State Buckeyes", "OSU", "bb0000", "666666"),
  team("cfb-mich", "130", "CFB", "Michigan Wolverines", "MICH", "00274c", "ffcb05"),
  team("cfb-tex", "251", "CFB", "Texas Longhorns", "TEX", "bf5700", "ffffff"),
  team("cfb-usc", "30", "CFB", "USC Trojans", "USC", "990000", "ffcc00"),
  team("cfb-nd", "87", "CFB", "Notre Dame Fighting Irish", "ND", "0c2340", "c99700"),
  team("cfb-clem", "228", "CFB", "Clemson Tigers", "CLEM", "f56600", "522d80"),
  team("cfb-lsu", "99", "CFB", "LSU Tigers", "LSU", "461d7c", "fdd023"),
  team("cfb-ore", "248", "CFB", "Oregon Ducks", "ORE", "154733", "fee123"),
  team("cfb-psu", "213", "CFB", "Penn State Nittany Lions", "PSU", "041e42", "ffffff"),
  team("cfb-fla", "57", "CFB", "Florida Gators", "FLA", "0021a5", "fa4616"),
  // CBB
  team("cbb-duke", "150", "CBB", "Duke Blue Devils", "DUKE", "003087", "ffffff"),
  team("cbb-uk", "96", "CBB", "Kentucky Wildcats", "UK", "0033a0", "ffffff"),
  team("cbb-ku", "2305", "CBB", "Kansas Jayhawks", "KU", "0051ba", "e8000d"),
  team("cbb-unc", "153", "CBB", "North Carolina Tar Heels", "UNC", "7bafd4", "13294b"),
  team("cbb-conn", "41", "CBB", "UConn Huskies", "CONN", "000e2f", "ffffff"),
  team("cbb-gonz", "2250", "CBB", "Gonzaga Bulldogs", "GONZ", "00205b", "c8102e"),
  team("cbb-ucla", "26", "CBB", "UCLA Bruins", "UCLA", "2d68c4", "f2a900"),
  team("cbb-msu", "127", "CBB", "Michigan State Spartans", "MSU", "18453b", "ffffff"),
  team("cbb-pur", "2509", "CBB", "Purdue Boilermakers", "PUR", "ceb888", "000000"),
  team("cbb-ariz", "12", "CBB", "Arizona Wildcats", "ARIZ", "cc0033", "003366"),
  team("cbb-hou", "248", "CBB", "Houston Cougars", "HOU", "c8102e", "ffffff"),
  team("cbb-tenn", "2633", "CBB", "Tennessee Volunteers", "TENN", "ff8200", "ffffff"),
];

function findTeam(id: string): Team {
  const t = MOCK_TEAMS.find((x) => x.id === id);
  if (!t) throw new Error(`Missing team ${id}`);
  return t;
}

function game(partial: Omit<Game, "created_at" | "updated_at" | "home_team" | "away_team"> & {
  home_team_id: string;
  away_team_id: string;
}): Game {
  const stamp = new Date().toISOString();
  return {
    ...partial,
    home_team: findTeam(partial.home_team_id),
    away_team: findTeam(partial.away_team_id),
    created_at: stamp,
    updated_at: stamp,
  };
}

/** Relative fixture schedule so Yesterday / Today / Upcoming always have games */
export function buildMockGames(): Game[] {
  return buildMockGamesList();
}

/**
 * Single shared slate for the whole mock layer.
 * Calling `buildMockGames()` thrice at module load used to allocate three
 * identical arrays; matchup/pro/provider now share this snapshot so game ids
 * and relative dates never diverge across modules.
 */
let _cachedMockGames: Game[] | null = null;

export function getMockGames(): Game[] {
  if (!_cachedMockGames) {
    _cachedMockGames = buildMockGamesList();
  }
  return _cachedMockGames;
}

function buildMockGamesList(): Game[] {
  return [
    // Yesterday — finals
    game({
      id: "game-y1",
      espn_id: "y1",
      league: "NFL",
      home_team_id: "nfl-kc",
      away_team_id: "nfl-buf",
      scheduled_date: atHour(-1, 13, 0),
      status: "final",
      home_score: 27,
      away_score: 24,
      period: "Final",
      venue_name: "Arrowhead Stadium",
      venue_city: "Kansas City",
      broadcast: "CBS",
      odds_home_ml: -140,
      odds_away_ml: 120,
      odds_spread: -3,
      odds_total: 48.5,
    }),
    game({
      id: "game-y2",
      espn_id: "y2",
      league: "NBA",
      home_team_id: "nba-bos",
      away_team_id: "nba-nyk",
      scheduled_date: atHour(-1, 19, 30),
      status: "final",
      home_score: 112,
      away_score: 108,
      period: "Final",
      venue_name: "TD Garden",
      venue_city: "Boston",
      broadcast: "TNT",
      odds_home_ml: -165,
      odds_away_ml: 140,
      odds_spread: -4.5,
      odds_total: 220.5,
    }),
    game({
      id: "game-y3",
      espn_id: "y3",
      league: "NFL",
      home_team_id: "nfl-phi",
      away_team_id: "nfl-dal",
      scheduled_date: atHour(-1, 16, 25),
      status: "final",
      home_score: 31,
      away_score: 17,
      period: "Final",
      venue_name: "Lincoln Financial Field",
      venue_city: "Philadelphia",
      broadcast: "FOX",
      odds_home_ml: -180,
      odds_away_ml: 155,
      odds_spread: -5.5,
      odds_total: 46,
    }),
    // Today — mix of live + scheduled
    game({
      id: "game-t1",
      espn_id: "t1",
      league: "NFL",
      home_team_id: "nfl-sf",
      away_team_id: "nfl-det",
      scheduled_date: atHour(0, 13, 0),
      status: "live",
      home_score: 17,
      away_score: 14,
      period: "Q3",
      clock: "8:42",
      possession: "home",
      down: 2,
      distance: 7,
      venue_name: "Levi's Stadium",
      venue_city: "Santa Clara",
      broadcast: "FOX",
      odds_home_ml: -110,
      odds_away_ml: -110,
      odds_spread: -1.5,
      odds_total: 47.5,
    }),
    game({
      id: "game-t2",
      espn_id: "t2",
      league: "NBA",
      home_team_id: "nba-lal",
      away_team_id: "nba-den",
      scheduled_date: atHour(0, 15, 0),
      status: "live",
      home_score: 68,
      away_score: 72,
      period: "Q2",
      clock: "3:15",
      possession: "away",
      venue_name: "Crypto.com Arena",
      venue_city: "Los Angeles",
      broadcast: "ESPN",
      odds_home_ml: 125,
      odds_away_ml: -145,
      odds_spread: 3.5,
      odds_total: 228.5,
    }),
    game({
      id: "game-t3",
      espn_id: "t3",
      league: "NFL",
      home_team_id: "nfl-bal",
      away_team_id: "nfl-cin",
      scheduled_date: atHour(0, 20, 20),
      status: "scheduled",
      venue_name: "M&T Bank Stadium",
      venue_city: "Baltimore",
      broadcast: "NBC",
      odds_home_ml: -160,
      odds_away_ml: 135,
      odds_spread: -3.5,
      odds_total: 44.5,
      special_type: "wild_card",
    }),
    game({
      id: "game-t4",
      espn_id: "t4",
      league: "NBA",
      home_team_id: "nba-gsw",
      away_team_id: "nba-mia",
      scheduled_date: atHour(0, 22, 0),
      status: "scheduled",
      venue_name: "Chase Center",
      venue_city: "San Francisco",
      broadcast: "TNT",
      odds_home_ml: -130,
      odds_away_ml: 110,
      odds_spread: -2.5,
      odds_total: 218,
      special_type: "all_star",
    }),
    // Upcoming
    game({
      id: "game-u1",
      espn_id: "u1",
      league: "NFL",
      home_team_id: "nfl-buf",
      away_team_id: "nfl-phi",
      scheduled_date: atHour(1, 16, 25),
      status: "scheduled",
      venue_name: "Highmark Stadium",
      venue_city: "Orchard Park",
      broadcast: "CBS",
      odds_home_ml: -125,
      odds_away_ml: 105,
      odds_spread: -2.5,
      odds_total: 49,
      special_type: "playoffs",
    }),
    game({
      id: "game-u2",
      espn_id: "u2",
      league: "NBA",
      home_team_id: "nba-nyk",
      away_team_id: "nba-bos",
      scheduled_date: atHour(1, 19, 30),
      status: "scheduled",
      venue_name: "Madison Square Garden",
      venue_city: "New York",
      broadcast: "ABC",
      odds_home_ml: 150,
      odds_away_ml: -175,
      odds_spread: 4.5,
      odds_total: 224.5,
      special_type: "playoffs",
    }),
    game({
      id: "game-u3",
      espn_id: "u3",
      league: "NFL",
      home_team_id: "nfl-dal",
      away_team_id: "nfl-sf",
      scheduled_date: atHour(2, 20, 15),
      status: "scheduled",
      venue_name: "AT&T Stadium",
      venue_city: "Arlington",
      broadcast: "FOX",
      odds_home_ml: 180,
      odds_away_ml: -220,
      odds_spread: 6.5,
      odds_total: 45.5,
      special_type: "super_bowl",
    }),
    game({
      id: "game-u4",
      espn_id: "u4",
      league: "NBA",
      home_team_id: "nba-den",
      away_team_id: "nba-lal",
      scheduled_date: atHour(3, 21, 0),
      status: "scheduled",
      venue_name: "Ball Arena",
      venue_city: "Denver",
      broadcast: "ABC",
      odds_home_ml: -155,
      odds_away_ml: 130,
      odds_spread: -4,
      odds_total: 226,
      special_type: "championship",
    }),
    // CFB
    game({
      id: "game-cfb-y1",
      espn_id: "cfb-y1",
      league: "CFB",
      home_team_id: "cfb-ala",
      away_team_id: "cfb-uga",
      scheduled_date: atHour(-1, 15, 30),
      status: "final",
      home_score: 27,
      away_score: 24,
      period: "Final",
      venue_name: "Bryant-Denny Stadium",
      venue_city: "Tuscaloosa",
      broadcast: "CBS",
      odds_home_ml: -135,
      odds_away_ml: 115,
      odds_spread: -3,
      odds_total: 52.5,
    }),
    game({
      id: "game-cfb-t1",
      espn_id: "cfb-t1",
      league: "CFB",
      home_team_id: "cfb-osu",
      away_team_id: "cfb-mich",
      scheduled_date: atHour(0, 12, 0),
      status: "live",
      home_score: 21,
      away_score: 17,
      period: "Q3",
      clock: "6:18",
      possession: "away",
      down: 3,
      distance: 5,
      venue_name: "Ohio Stadium",
      venue_city: "Columbus",
      broadcast: "FOX",
      odds_home_ml: -160,
      odds_away_ml: 140,
      odds_spread: -3.5,
      odds_total: 48.5,
    }),
    game({
      id: "game-cfb-u1",
      espn_id: "cfb-u1",
      league: "CFB",
      home_team_id: "cfb-tex",
      away_team_id: "cfb-ore",
      scheduled_date: atHour(2, 19, 30),
      status: "scheduled",
      venue_name: "Darrell K Royal Stadium",
      venue_city: "Austin",
      broadcast: "ABC",
      odds_home_ml: -110,
      odds_away_ml: -110,
      odds_spread: -1.5,
      odds_total: 55,
      special_type: "championship",
    }),
    // CBB
    game({
      id: "game-cbb-y1",
      espn_id: "cbb-y1",
      league: "CBB",
      home_team_id: "cbb-duke",
      away_team_id: "cbb-unc",
      scheduled_date: atHour(-1, 20, 0),
      status: "final",
      home_score: 78,
      away_score: 74,
      period: "Final",
      venue_name: "Cameron Indoor Stadium",
      venue_city: "Durham",
      broadcast: "ESPN",
      odds_home_ml: -145,
      odds_away_ml: 125,
      odds_spread: -3.5,
      odds_total: 152.5,
    }),
    game({
      id: "game-cbb-t1",
      espn_id: "cbb-t1",
      league: "CBB",
      home_team_id: "cbb-ku",
      away_team_id: "cbb-uk",
      scheduled_date: atHour(0, 19, 0),
      status: "scheduled",
      venue_name: "Allen Fieldhouse",
      venue_city: "Lawrence",
      broadcast: "CBS",
      odds_home_ml: -120,
      odds_away_ml: 100,
      odds_spread: -2,
      odds_total: 148,
      special_type: "playoffs",
    }),
    game({
      id: "game-cbb-u1",
      espn_id: "cbb-u1",
      league: "CBB",
      home_team_id: "cbb-conn",
      away_team_id: "cbb-pur",
      scheduled_date: atHour(1, 20, 30),
      status: "scheduled",
      venue_name: "Gampel Pavilion",
      venue_city: "Storrs",
      broadcast: "TBS",
      odds_home_ml: -130,
      odds_away_ml: 110,
      odds_spread: -2.5,
      odds_total: 143.5,
      special_type: "championship",
    }),
  ].map(enrichGame);
}

/* -------------------------------------------------------------------------- */
/* Card enrichment                                                            */
/* -------------------------------------------------------------------------- */
/*
 * Records, form, weather and streaming are derived rather than written into
 * each of the seventeen game literals above — that keeps the fixtures readable
 * and means a new game automatically gets a full card.
 *
 * Everything here is seeded off the game id, so a given game always shows the
 * same numbers. Without that, every refetch would reshuffle the UI and any
 * screenshot comparison would be noise.
 */

function seeded(seed: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length) % items.length];
}

function between(random: () => number, min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

/** Venues that are domed or otherwise weather-proof. */
const INDOOR_VENUES = new Set([
  "Mercedes-Benz Stadium",
  "AT&T Stadium",
  "Ford Field",
  "U.S. Bank Stadium",
  "Caesars Superdome",
  "Lucas Oil Stadium",
  "State Farm Stadium",
  "NRG Stadium",
  "Allegiant Stadium",
  "SoFi Stadium",
]);

const OUTDOOR_CONDITIONS: {
  icon: NonNullable<Game["weather"]>["icon"];
  condition: string;
}[] = [
  { icon: "clear", condition: "Clear" },
  { icon: "partly_cloudy", condition: "Partly cloudy" },
  { icon: "cloudy", condition: "Overcast" },
  { icon: "rain", condition: "Light rain" },
  { icon: "snow", condition: "Light snow" },
  { icon: "wind", condition: "Windy" },
];

function buildWeather(g: Game, random: () => number): Game["weather"] {
  // Basketball is always indoors; football depends on the venue.
  const indoor =
    g.league === "NBA" ||
    g.league === "CBB" ||
    (g.venue_name ? INDOOR_VENUES.has(g.venue_name) : false);

  if (indoor) {
    return {
      temperature_f: 72,
      condition: "Indoor",
      icon: "indoor",
      is_indoor: true,
    };
  }

  const conditions = pick(random, OUTDOOR_CONDITIONS);
  const temperature =
    conditions.icon === "snow"
      ? between(random, 18, 33)
      : between(random, 34, 74);

  return {
    temperature_f: temperature,
    condition: conditions.condition,
    icon: conditions.icon,
    wind_mph: between(random, 3, 24),
    precipitation_chance:
      conditions.icon === "rain" || conditions.icon === "snow"
        ? between(random, 40, 90)
        : between(random, 0, 20),
  };
}

/** Streaming simulcasts, keyed off the linear broadcaster where one applies. */
const SIMULCASTS: Record<string, string[]> = {
  NBC: ["Peacock"],
  CBS: ["Paramount+"],
  ESPN: ["ESPN+"],
  ABC: ["ESPN+"],
  FOX: ["Fubo"],
  TNT: ["Max"],
};

function buildForm(random: () => number): string[] {
  return Array.from({ length: 5 }, () => (random() > 0.42 ? "W" : "L"));
}

function enrichGame(g: Game): Game {
  const random = seeded(g.id);

  const homeWins = between(random, 4, 13);
  const homeLosses = between(random, 1, 9);
  const awayWins = between(random, 4, 13);
  const awayLosses = between(random, 1, 9);

  const streaming = g.broadcast ? SIMULCASTS[g.broadcast] : undefined;

  return {
    ...g,
    home_record: `${homeWins}-${homeLosses}`,
    away_record: `${awayWins}-${awayLosses}`,
    home_form: buildForm(random),
    away_form: buildForm(random),
    streaming,
    weather: buildWeather(g, random),
  };
}

export function buildMockFantasyRoster(): FantasyPlayer[] {
  return [
    {
      id: "fp-1",
      name: "Patrick Mahomes",
      shortName: "P. Mahomes",
      position: "QB",
      teamAbbreviation: "KC",
      teamLogo: findTeam("nfl-kc").logo_url,
      fantasyPoints: 24.6,
      projectedPoints: 22.1,
      gameStatus: "final",
      opponentAbbreviation: "BUF",
      isHome: true,
    },
    {
      id: "fp-2",
      name: "Jahmyr Gibbs",
      shortName: "J. Gibbs",
      position: "RB",
      teamAbbreviation: "DET",
      teamLogo: findTeam("nfl-det").logo_url,
      fantasyPoints: 18.4,
      projectedPoints: 16.2,
      gameStatus: "live",
      gameClock: "Q3 8:42",
      opponentAbbreviation: "SF",
      isHome: false,
    },
    {
      id: "fp-3",
      name: "Amon-Ra St. Brown",
      shortName: "A. St. Brown",
      position: "WR",
      teamAbbreviation: "DET",
      teamLogo: findTeam("nfl-det").logo_url,
      fantasyPoints: 14.2,
      projectedPoints: 15.8,
      gameStatus: "live",
      gameClock: "Q3 8:42",
      opponentAbbreviation: "SF",
      isHome: false,
    },
    {
      id: "fp-4",
      name: "CeeDee Lamb",
      shortName: "C. Lamb",
      position: "WR",
      teamAbbreviation: "DAL",
      teamLogo: findTeam("nfl-dal").logo_url,
      fantasyPoints: 0,
      projectedPoints: 17.4,
      gameStatus: "scheduled",
      opponentAbbreviation: "PHI",
      isHome: false,
    },
    {
      id: "fp-5",
      name: "Travis Kelce",
      shortName: "T. Kelce",
      position: "TE",
      teamAbbreviation: "KC",
      teamLogo: findTeam("nfl-kc").logo_url,
      fantasyPoints: 11.8,
      projectedPoints: 12.5,
      gameStatus: "final",
      opponentAbbreviation: "BUF",
      isHome: true,
    },
    {
      id: "fp-6",
      name: "Jalen Hurts",
      shortName: "J. Hurts",
      position: "QB",
      teamAbbreviation: "PHI",
      teamLogo: findTeam("nfl-phi").logo_url,
      fantasyPoints: 28.1,
      projectedPoints: 21.0,
      gameStatus: "final",
      opponentAbbreviation: "DAL",
      isHome: true,
    },
    {
      id: "fp-7",
      name: "Lamar Jackson",
      shortName: "L. Jackson",
      position: "QB",
      teamAbbreviation: "BAL",
      teamLogo: findTeam("nfl-bal").logo_url,
      fantasyPoints: 0,
      projectedPoints: 23.4,
      gameStatus: "scheduled",
      opponentAbbreviation: "CIN",
      isHome: true,
    },
    {
      id: "fp-8",
      name: "Saquon Barkley",
      shortName: "S. Barkley",
      position: "RB",
      teamAbbreviation: "PHI",
      teamLogo: findTeam("nfl-phi").logo_url,
      fantasyPoints: 22.3,
      projectedPoints: 18.6,
      gameStatus: "final",
      opponentAbbreviation: "DAL",
      isHome: true,
    },
  ];
}

function row(
  key: string,
  label: string,
  leftDisplay: string,
  rightDisplay: string,
  leftValue: number,
  rightValue: number,
  kind: GameCompareStatRow["kind"] = "number"
): GameCompareStatRow {
  return {
    key,
    label,
    leftDisplay,
    rightDisplay,
    leftValue,
    rightValue,
    kind,
  };
}

function footballCompareStats(g: Game): GameCompareStatRow[] {
  const awayPts = g.away_score ?? 0;
  const homePts = g.home_score ?? 0;
  // Slightly favor the leading team for mock realism
  const awayLead = awayPts >= homePts;

  return [
    row("points", "Points", String(awayPts), String(homePts), awayPts, homePts),
    row(
      "totalYards",
      "Total Yards",
      awayLead ? "312" : "298",
      awayLead ? "298" : "341",
      awayLead ? 312 : 298,
      awayLead ? 298 : 341
    ),
    row(
      "passYards",
      "Passing Yards",
      awayLead ? "214" : "189",
      awayLead ? "201" : "246",
      awayLead ? 214 : 189,
      awayLead ? 201 : 246
    ),
    row(
      "rushYards",
      "Rushing Yards",
      awayLead ? "98" : "109",
      awayLead ? "97" : "95",
      awayLead ? 98 : 109,
      awayLead ? 97 : 95
    ),
    row(
      "firstDowns",
      "1st Downs",
      awayLead ? "18" : "16",
      awayLead ? "17" : "21",
      awayLead ? 18 : 16,
      awayLead ? 17 : 21
    ),
    row(
      "thirdDown",
      "3rd Down Eff",
      awayLead ? "5/11" : "4/12",
      awayLead ? "6/13" : "7/12",
      awayLead ? 45.5 : 33.3,
      awayLead ? 46.2 : 58.3,
      "percent"
    ),
    row(
      "fourthDown",
      "4th Down Eff",
      "1/2",
      "0/1",
      50,
      0,
      "percent"
    ),
    row(
      "redZone",
      "Red Zone",
      awayLead ? "2/3" : "1/2",
      awayLead ? "1/2" : "3/4",
      awayLead ? 66.7 : 50,
      awayLead ? 50 : 75,
      "percent"
    ),
    row(
      "compAtt",
      "Comp/Att",
      awayLead ? "18/27" : "16/29",
      awayLead ? "19/28" : "22/31",
      awayLead ? 66.7 : 55.2,
      awayLead ? 67.9 : 71.0,
      "ratio"
    ),
    row(
      "sacks",
      "Sacks-Yards Lost",
      "2-14",
      "1-7",
      2,
      1
    ),
    row(
      "turnovers",
      "Turnovers",
      "1",
      "2",
      1,
      2
    ),
    row(
      "penalties",
      "Penalties-Yards",
      "5-40",
      "4-35",
      40,
      35
    ),
    row(
      "possession",
      "Possession",
      awayLead ? "28:42" : "26:15",
      awayLead ? "31:18" : "33:45",
      awayLead ? 1722 : 1575,
      awayLead ? 1878 : 2025,
      "time"
    ),
    row(
      "yardsPerPlay",
      "Yards/Play",
      awayLead ? "5.8" : "5.1",
      awayLead ? "5.4" : "6.2",
      awayLead ? 5.8 : 5.1,
      awayLead ? 5.4 : 6.2
    ),
    row(
      "plays",
      "Total Plays",
      awayLead ? "54" : "58",
      awayLead ? "55" : "55",
      awayLead ? 54 : 58,
      55
    ),
  ];
}

function basketballCompareStats(g: Game): GameCompareStatRow[] {
  const awayPts = g.away_score ?? 0;
  const homePts = g.home_score ?? 0;
  const awayLead = awayPts >= homePts;

  return [
    row("points", "Points", String(awayPts), String(homePts), awayPts, homePts),
    row(
      "fgPct",
      "FG%",
      awayLead ? "47.2" : "44.1",
      awayLead ? "45.8" : "51.1",
      awayLead ? 47.2 : 44.1,
      awayLead ? 45.8 : 51.1,
      "percent"
    ),
    row(
      "fgMadeAtt",
      "Field Goals",
      awayLead ? "26/55" : "24/58",
      awayLead ? "25/54" : "28/55",
      awayLead ? 47.2 : 41.4,
      awayLead ? 46.3 : 50.9,
      "ratio"
    ),
    row(
      "threePct",
      "3PT%",
      awayLead ? "38.1" : "33.3",
      awayLead ? "35.0" : "42.9",
      awayLead ? 38.1 : 33.3,
      awayLead ? 35.0 : 42.9,
      "percent"
    ),
    row(
      "threeMadeAtt",
      "3-Pointers",
      awayLead ? "8/21" : "7/21",
      awayLead ? "7/20" : "9/21",
      awayLead ? 8 : 7,
      awayLead ? 7 : 9
    ),
    row(
      "ftPct",
      "FT%",
      "81.8",
      "85.7",
      81.8,
      85.7,
      "percent"
    ),
    row(
      "rebounds",
      "Rebounds",
      awayLead ? "38" : "34",
      awayLead ? "36" : "41",
      awayLead ? 38 : 34,
      awayLead ? 36 : 41
    ),
    row(
      "offReb",
      "Off. Rebounds",
      "9",
      "11",
      9,
      11
    ),
    row(
      "defReb",
      "Def. Rebounds",
      awayLead ? "29" : "23",
      awayLead ? "25" : "30",
      awayLead ? 29 : 23,
      awayLead ? 25 : 30
    ),
    row(
      "assists",
      "Assists",
      awayLead ? "22" : "18",
      awayLead ? "20" : "24",
      awayLead ? 22 : 18,
      awayLead ? 20 : 24
    ),
    row(
      "steals",
      "Steals",
      "7",
      "5",
      7,
      5
    ),
    row(
      "blocks",
      "Blocks",
      "4",
      "3",
      4,
      3
    ),
    row(
      "turnovers",
      "Turnovers",
      "11",
      "13",
      11,
      13
    ),
    row(
      "fastBreak",
      "Fast Break Pts",
      awayLead ? "14" : "8",
      awayLead ? "10" : "16",
      awayLead ? 14 : 8,
      awayLead ? 10 : 16
    ),
    row(
      "paint",
      "Points in Paint",
      awayLead ? "36" : "28",
      awayLead ? "32" : "40",
      awayLead ? 36 : 28,
      awayLead ? 32 : 40
    ),
    row(
      "fouls",
      "Fouls",
      "16",
      "18",
      16,
      18
    ),
  ];
}

export function buildGameDetail(g: Game): GameDetailResponse {
  const isFootball = g.league === "NFL" || g.league === "CFB";
  return {
    gameId: g.id,
    league: g.league,
    header: {
      status: g.status,
      period: g.period,
      clock: g.clock,
      possession: g.possession,
      situation:
        isFootball && g.status === "live"
          ? {
              downDistanceText:
                g.down && g.distance
                  ? `${g.down}${["st", "nd", "rd", "th"][Math.min(g.down - 1, 3)]} & ${g.distance}`
                  : undefined,
              possessionTeamSide: g.possession,
              yardLine: 45,
            }
          : undefined,
    },
    compareStats: isFootball
      ? footballCompareStats(g)
      : basketballCompareStats(g),
    playerStats:
      g.home_team && g.away_team
        ? buildMockPlayerStats(g.id, g.home_team, g.away_team)
        : undefined,
    statsAvailable: true,
    fetchedAt: new Date().toISOString(),
  };
}

export function buildSeedBets(games: Game[]): UserBet[] {
  const live = games.find((g) => g.id === "game-t1");
  const final = games.find((g) => g.id === "game-y1");
  const stamp = new Date().toISOString();
  const bets: UserBet[] = [];

  if (live) {
    bets.push({
      id: "bet-1",
      user_id: "local",
      game_id: live.id,
      game: live,
      bet_type: "spread",
      bet_side: "home",
      team_id: live.home_team_id,
      team: live.home_team,
      amount: 50,
      odds: -110,
      line: -1.5,
      open_odds: -110,
      open_line: -2.5,
      closing_odds: -115,
      closing_line: -1.5,
      units: 0.5,
      description: `${live.home_team?.abbreviation} -1.5`,
      status: "pending",
      sportsbook: "DraftKings",
      created_at: stamp,
      updated_at: stamp,
    });
  }

  if (final) {
    bets.push({
      id: "bet-2",
      user_id: "local",
      game_id: final.id,
      game: final,
      bet_type: "moneyline",
      team_id: final.home_team_id,
      team: final.home_team,
      amount: 25,
      odds: -140,
      open_odds: -130,
      closing_odds: -145,
      units: 0.25,
      description: `${final.home_team?.abbreviation} ML`,
      status: "won",
      result_amount: 17.86,
      sportsbook: "FanDuel",
      settled_at: stamp,
      created_at: stamp,
      updated_at: stamp,
    });
  }

  return bets;
}

export const DEFAULT_FAVORITE_TEAMS = ["nfl-kc", "nfl-sf", "nba-lal", "nba-bos"];

/** Leagues followed out of the box; drives the "My leagues" landing scope. */
export const DEFAULT_PREFERRED_LEAGUES: League[] = ["NFL", "NBA"];
