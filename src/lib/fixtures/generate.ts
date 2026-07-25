import { LEAGUES } from "../leagues";
import type {
  BoxScoreTeam,
  Competitor,
  EventLeader,
  EventState,
  FieldEntry,
  FieldEvent,
  GameDetail,
  HeadToHeadGame,
  LeagueId,
  MatchEvent,
  NewsItem,
  PlayItem,
  PlayerBoxGroup,
  PlayerDetail,
  PlayerRef,
  SearchResult,
  SportEvent,
  StandingGroup,
  StatGroup,
  TeamDetail,
  TeamRef,
} from "../types";
import { isMatch } from "../types";
import { FIXTURE_COURSES, FIXTURE_GOLFERS, FIXTURE_TEAMS, type FixtureTeam } from "./teams";
import { FIXTURE_PLAYERS, type FixturePlayer } from "./players";

/**
 * Deterministic fixture generator.
 *
 * Every value is derived from a string seed, so the same event id always yields
 * the same score, odds and box score. That matters for two reasons: server and
 * client renders agree, and the UI doesn't reshuffle on every refresh while
 * you're working on it.
 */

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string) {
  let state = hash(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

function pick<T>(random: () => number, items: T[]): T {
  return items[Math.floor(random() * items.length) % items.length];
}

function range(random: () => number, min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

/** Anchor the fixture "today" to midnight so repeated calls stay stable. */
function baseDate(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

const SCORE_RANGES: Record<string, [number, number]> = {
  football: [3, 38],
  basketball: [88, 129],
  baseball: [0, 9],
  hockey: [0, 6],
  soccer: [0, 4],
  golf: [0, 0],
};

function scoreRange(league: LeagueId): [number, number] {
  const config = LEAGUES[league];
  if (league === "wnba") return [64, 95];
  if (league === "ncaab") return [58, 88];
  if (league === "ncaaf") return [7, 45];
  return SCORE_RANGES[config.sport] ?? [0, 5];
}

function toTeamRef(team: FixtureTeam, league: LeagueId, random: () => number): TeamRef {
  const wins = range(random, 4, 14);
  const losses = range(random, 2, 12);
  return {
    id: team.id,
    league,
    name: team.name,
    location: team.location,
    abbreviation: team.abbreviation,
    displayName: `${team.location} ${team.name}`.trim(),
    color: team.color,
    record: `${wins}-${losses}`,
  };
}

function playersForTeam(league: LeagueId, abbr: string): FixturePlayer[] {
  return (FIXTURE_PLAYERS[league] ?? []).filter((p) => p.teamAbbr === abbr);
}

function fallbackPlayer(league: LeagueId, team: TeamRef, index: number): FixturePlayer {
  const first = ["Chris", "Marcus", "Devin", "Tyler", "Jordan", "Malik", "Evan", "Cole"];
  const last = ["Reed", "Barnes", "Ellis", "Nolan", "Vance", "Pierce", "Hayes", "Quinn"];
  const random = rng(`${league}-${team.id}-${index}`);
  return {
    id: `fx-${team.id}-${index}`,
    name: `${pick(random, first)} ${pick(random, last)}`,
    position: pick(random, ["G", "F", "C", "QB", "RB", "WR", "D", "M"]),
    jersey: `${range(random, 1, 55)}`,
    teamAbbr: team.abbreviation,
  };
}

function toPlayerRef(player: FixturePlayer, league: LeagueId, team?: TeamRef): PlayerRef {
  return {
    id: player.id,
    league,
    name: player.name,
    shortName: player.name.split(" ").slice(-1)[0],
    position: player.position,
    jersey: player.jersey,
    teamId: team?.id,
    teamName: team?.displayName,
  };
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

function buildStatus(
  league: LeagueId,
  state: EventState,
  startsAt: string,
  random: () => number,
) {
  const config = LEAGUES[league];
  const kickoff = new Date(startsAt);
  const timeLabel = kickoff.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  if (state === "live") {
    const period = range(random, 1, config.regularPeriods);
    const clock = `${range(random, 0, 11)}:${`${range(random, 0, 59)}`.padStart(2, "0")}`;
    const detail =
      config.sport === "baseball"
        ? `${pick(random, ["Top", "Bot"])} ${period}`
        : `${config.periodLabel}${period} ${clock}`;
    return { state, detail, shortDetail: detail, period, clock, startsAt };
  }

  if (state === "final") {
    const overtime = random() > 0.85;
    const detail = overtime ? "Final/OT" : "Final";
    return { state, detail, shortDetail: detail, startsAt };
  }

  if (state === "postponed") {
    return { state, detail: "Postponed", shortDetail: "PPD", startsAt };
  }

  return { state, detail: timeLabel, shortDetail: timeLabel, startsAt };
}

/* -------------------------------------------------------------------------- */
/* Leaders                                                                    */
/* -------------------------------------------------------------------------- */

function statLineFor(league: LeagueId, random: () => number): { category: string; label: string; value: string } {
  const sport = LEAGUES[league].sport;
  switch (sport) {
    case "football":
      return {
        category: "passingYards",
        label: "PASS",
        value: `${range(random, 180, 380)} YDS, ${range(random, 0, 4)} TD`,
      };
    case "basketball":
      return {
        category: "points",
        label: "PTS",
        value: `${range(random, 14, 38)} PTS, ${range(random, 2, 12)} REB`,
      };
    case "baseball":
      return {
        category: "hits",
        label: "BAT",
        value: `${range(random, 1, 4)}-${range(random, 4, 5)}, ${range(random, 0, 3)} RBI`,
      };
    case "hockey":
      return {
        category: "points",
        label: "PTS",
        value: `${range(random, 1, 3)}G, ${range(random, 0, 3)}A`,
      };
    case "soccer":
      return {
        category: "goals",
        label: "GOALS",
        value: `${range(random, 1, 2)} G, ${range(random, 0, 2)} A`,
      };
    default:
      return { category: "score", label: "SCORE", value: "—" };
  }
}

function buildLeaders(league: LeagueId, competitors: Competitor[], seed: string): EventLeader[] {
  const leaders: EventLeader[] = [];

  competitors.forEach((competitor, index) => {
    const random = rng(`${seed}-leader-${index}`);
    const roster = playersForTeam(league, competitor.team.abbreviation);
    const player = roster.length
      ? pick(random, roster)
      : fallbackPlayer(league, competitor.team, index);
    const line = statLineFor(league, random);

    leaders.push({
      category: line.category,
      displayName: line.label,
      statLine: line.value,
      player: toPlayerRef(player, league, competitor.team),
    });
  });

  return leaders;
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

function buildMatch(
  league: LeagueId,
  index: number,
  dayOffset: number,
  forcedState?: EventState,
): MatchEvent | null {
  const teams = FIXTURE_TEAMS[league];
  if (teams.length < 2) return null;

  const seed = `${league}-${dayOffset}-${index}`;
  const random = rng(seed);

  const awayIndex = (index * 2) % teams.length;
  const homeIndex = (index * 2 + 1) % teams.length;
  if (awayIndex === homeIndex) return null;

  const away = toTeamRef(teams[awayIndex], league, rng(`${seed}-away`));
  const home = toTeamRef(teams[homeIndex], league, rng(`${seed}-home`));

  // Spread the slate across the evening, and derive state from the day offset:
  // yesterday is final, today is a live/pre mix, future days are all upcoming.
  const start = baseDate();
  start.setDate(start.getDate() + dayOffset);
  start.setHours(13 + ((index * 3) % 9), (index % 2) * 30, 0, 0);

  let state: EventState;
  if (forcedState) {
    state = forcedState;
  } else if (dayOffset < 0) {
    state = "final";
  } else if (dayOffset > 0) {
    state = "pre";
  } else {
    state = index % 3 === 0 ? "live" : index % 4 === 1 ? "final" : "pre";
  }

  const config = LEAGUES[league];
  const [min, max] = scoreRange(league);
  const hasScore = state === "live" || state === "final";

  const awayScore = hasScore ? range(random, min, max) : undefined;
  let homeScore = hasScore ? range(random, min, max) : undefined;
  // Avoid ties in leagues that don't have them.
  if (state === "final" && awayScore === homeScore && config.sport !== "soccer") {
    homeScore = (homeScore ?? 0) + range(random, 1, 4);
  }

  const periods = state === "live" ? range(random, 1, config.regularPeriods) : config.regularPeriods;
  const splitScore = (total?: number) => {
    if (total === undefined) return undefined;
    const out: number[] = [];
    let remaining = total;
    for (let p = 0; p < periods; p += 1) {
      const isLast = p === periods - 1;
      const value = isLast ? Math.max(0, remaining) : Math.min(remaining, range(random, 0, Math.ceil(total / periods) + 3));
      out.push(value);
      remaining -= value;
    }
    return out;
  };

  const competitors: Competitor[] = [
    {
      team: away,
      homeAway: "away",
      score: awayScore,
      lineScores: splitScore(awayScore),
      winner: state === "final" && (awayScore ?? 0) > (homeScore ?? 0),
    },
    {
      team: home,
      homeAway: "home",
      score: homeScore,
      lineScores: splitScore(homeScore),
      winner: state === "final" && (homeScore ?? 0) > (awayScore ?? 0),
    },
  ];

  const networks = ["ESPN", "ABC", "FOX", "TNT", "NBC", "Prime Video", "Peacock", "CBS"];

  return {
    id: `fx-${league}-${dayOffset}-${index}`,
    league,
    name: `${away.displayName} at ${home.displayName}`,
    shortName: `${away.abbreviation} @ ${home.abbreviation}`,
    shape: "match",
    status: buildStatus(league, state, start.toISOString(), random),
    broadcasts: [{ network: pick(random, networks) }],
    venue: { name: `${home.location} ${pick(random, ["Arena", "Stadium", "Field", "Center"])}`, city: home.location },
    seasonPhase: config.sport === "football" ? `Week ${range(random, 1, 18)}` : undefined,
    leaders: state === "pre" ? undefined : buildLeaders(league, competitors, seed),
    competitors,
    situation:
      state === "live" && config.sport === "football"
        ? `${range(random, 1, 4)}${["st", "nd", "rd", "th"][range(random, 0, 3)]} & ${range(random, 1, 15)} at ${pick(random, [away.abbreviation, home.abbreviation])} ${range(random, 10, 45)}`
        : undefined,
    lastPlay: state === "live" ? buildPlayText(league, rng(`${seed}-lastplay`), away, home) : undefined,
  };
}

function buildField(league: LeagueId, dayOffset: number): FieldEvent {
  const seed = `${league}-golf-${dayOffset}`;
  const random = rng(seed);
  const course = pick(random, FIXTURE_COURSES);

  const start = baseDate();
  start.setDate(start.getDate() + dayOffset);
  start.setHours(8, 0, 0, 0);

  const state: EventState = dayOffset < 0 ? "final" : dayOffset > 0 ? "pre" : "live";
  const round = state === "final" ? 4 : state === "pre" ? 1 : range(random, 2, 3);

  const leaderboard: FieldEntry[] = FIXTURE_GOLFERS.map((name, index) => {
    const playerRandom = rng(`${seed}-${name}`);
    // Leaders sit deep under par; the field drifts back toward level.
    const toPar = index === 0 ? -range(playerRandom, 9, 16) : -range(playerRandom, 0, 14) + Math.floor(index / 3);
    const thru = state === "pre" ? undefined : state === "final" ? "F" : `${range(playerRandom, 6, 18)}`;
    const today = state === "pre" ? undefined : `${-range(playerRandom, -2, 5)}`;

    return {
      id: `fx-golf-${index}`,
      athleteId: `fx-golfer-${index}`,
      name,
      score: toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : `${toPar}`,
      position: "",
      thru,
      today: today === "0" ? "E" : today,
      country: pick(playerRandom, ["USA", "NIR", "NOR", "JPN", "ENG", "SWE", "KOR", "IRL"]),
    };
  })
    .sort((a, b) => parseScore(a.score) - parseScore(b.score))
    .map((entry, index, all) => {
      const tied = all.filter((e) => e.score === entry.score).length > 1;
      const position = `${tied ? "T" : ""}${all.findIndex((e) => e.score === entry.score) + 1}`;
      return { ...entry, position };
    });

  return {
    id: `fx-${league}-${dayOffset}`,
    league,
    name: course.event,
    shortName: course.event,
    shape: "field",
    status: {
      ...buildStatus(league, state, start.toISOString(), random),
      detail: state === "live" ? `Round ${round}` : state === "final" ? "Final" : "Round 1 · Thu",
      shortDetail: state === "live" ? `R${round}` : state === "final" ? "Final" : "Thu",
    },
    broadcasts: [{ network: pick(random, ["CBS", "NBC", "Golf Channel", "ESPN+"]) }],
    venue: { name: course.name },
    seasonPhase: state === "live" ? `Round ${round}` : undefined,
    leaderboard: leaderboard.slice(0, 10),
    courseName: course.name,
    purse: course.purse,
  };
}

function parseScore(score: string): number {
  if (score === "E") return 0;
  return Number(score.replace("+", "")) || 0;
}

/** Full field, used by the golf detail page. */
export function fixtureFullLeaderboard(league: LeagueId, dayOffset: number): FieldEntry[] {
  const event = buildField(league, dayOffset);
  const random = rng(`${league}-fullfield-${dayOffset}`);
  const extras: FieldEntry[] = Array.from({ length: 20 }, (_, i) => {
    const playerRandom = rng(`${league}-extra-${i}`);
    const toPar = range(playerRandom, 1, 9);
    return {
      id: `fx-golf-extra-${i}`,
      name: `${pick(playerRandom, ["Adam", "Keegan", "Billy", "Nick", "Si Woo", "Corey", "Denny", "Taylor"])} ${pick(playerRandom, ["Scott", "Bradley", "Horschel", "Taylor", "Kim", "Conners", "McCarthy", "Moore"])}`,
      score: `+${toPar}`,
      position: `${event.leaderboard.length + i + 1}`,
      thru: "F",
      today: `+${range(playerRandom, 0, 4)}`,
      country: pick(random, ["USA", "AUS", "CAN", "KOR"]),
    };
  });
  return [...event.leaderboard, ...extras];
}

export function fixtureScoreboard(league: LeagueId, dayOffset = 0): SportEvent[] {
  if (LEAGUES[league].shape === "field") return [buildField(league, dayOffset)];

  const teams = FIXTURE_TEAMS[league];
  const gameCount = Math.max(2, Math.floor(teams.length / 2));

  return Array.from({ length: gameCount }, (_, index) => buildMatch(league, index, dayOffset))
    .filter((event): event is MatchEvent => event !== null);
}

/* -------------------------------------------------------------------------- */
/* Game detail                                                                */
/* -------------------------------------------------------------------------- */

function buildPlayText(league: LeagueId, random: () => number, away: TeamRef, home: TeamRef): string {
  const sport = LEAGUES[league].sport;
  const team = pick(random, [away, home]);

  switch (sport) {
    case "football":
      return pick(random, [
        `${team.abbreviation} pass complete to the ${range(random, 20, 45)} for ${range(random, 4, 24)} yards`,
        `${team.abbreviation} rush up the middle for ${range(random, 1, 12)} yards`,
        `${team.abbreviation} field goal is GOOD from ${range(random, 28, 52)} yards`,
        `${team.abbreviation} TOUCHDOWN — ${range(random, 6, 38)} yard strike`,
      ]);
    case "basketball":
      return pick(random, [
        `${team.abbreviation} makes 26-foot three point jumper`,
        `${team.abbreviation} defensive rebound`,
        `${team.abbreviation} driving layup, and-one`,
        `${team.abbreviation} turnover, bad pass`,
      ]);
    case "baseball":
      return pick(random, [
        `Strikeout swinging`,
        `Single to left field`,
        `Home run to deep right — ${range(random, 380, 440)} ft`,
        `Ground out to shortstop`,
      ]);
    case "hockey":
      return pick(random, [
        `${team.abbreviation} GOAL — wrist shot, top shelf`,
        `${team.abbreviation} shot blocked in the slot`,
        `Penalty: ${team.abbreviation} tripping, 2:00`,
      ]);
    case "soccer":
      return pick(random, [
        `${team.abbreviation} GOAL — right footed shot from outside the box`,
        `Corner kick to ${team.abbreviation}`,
        `Yellow card shown to ${team.abbreviation}`,
      ]);
    default:
      return "Play";
  }
}

function buildTeamBox(league: LeagueId, competitors: Competitor[], seed: string): BoxScoreTeam[] {
  const sport = LEAGUES[league].sport;

  const labelsBySport: Record<string, { label: string; make: (r: () => number) => string }[]> = {
    football: [
      { label: "Total Yards", make: (r) => `${range(r, 210, 480)}` },
      { label: "Passing Yards", make: (r) => `${range(r, 120, 350)}` },
      { label: "Rushing Yards", make: (r) => `${range(r, 45, 190)}` },
      { label: "First Downs", make: (r) => `${range(r, 11, 28)}` },
      { label: "3rd Down Eff", make: (r) => `${range(r, 2, 9)}-${range(r, 10, 15)}` },
      { label: "Turnovers", make: (r) => `${range(r, 0, 3)}` },
      { label: "Possession", make: (r) => `${range(r, 24, 36)}:${`${range(r, 0, 59)}`.padStart(2, "0")}` },
    ],
    basketball: [
      { label: "Field Goal %", make: (r) => `${range(r, 39, 53)}.${range(r, 0, 9)}` },
      { label: "3PT %", make: (r) => `${range(r, 28, 45)}.${range(r, 0, 9)}` },
      { label: "Free Throw %", make: (r) => `${range(r, 68, 92)}.${range(r, 0, 9)}` },
      { label: "Rebounds", make: (r) => `${range(r, 33, 54)}` },
      { label: "Assists", make: (r) => `${range(r, 18, 33)}` },
      { label: "Turnovers", make: (r) => `${range(r, 8, 18)}` },
      { label: "Points in Paint", make: (r) => `${range(r, 30, 62)}` },
    ],
    baseball: [
      { label: "Hits", make: (r) => `${range(r, 3, 14)}` },
      { label: "Errors", make: (r) => `${range(r, 0, 2)}` },
      { label: "Left on Base", make: (r) => `${range(r, 3, 11)}` },
      { label: "Strikeouts", make: (r) => `${range(r, 4, 14)}` },
      { label: "Walks", make: (r) => `${range(r, 0, 7)}` },
    ],
    hockey: [
      { label: "Shots on Goal", make: (r) => `${range(r, 18, 41)}` },
      { label: "Power Play", make: (r) => `${range(r, 0, 3)}/${range(r, 1, 5)}` },
      { label: "Faceoff %", make: (r) => `${range(r, 41, 60)}.${range(r, 0, 9)}` },
      { label: "Hits", make: (r) => `${range(r, 12, 38)}` },
      { label: "Blocked Shots", make: (r) => `${range(r, 6, 24)}` },
    ],
    soccer: [
      { label: "Possession %", make: (r) => `${range(r, 38, 62)}` },
      { label: "Shots", make: (r) => `${range(r, 5, 21)}` },
      { label: "Shots on Target", make: (r) => `${range(r, 1, 9)}` },
      { label: "Corners", make: (r) => `${range(r, 1, 11)}` },
      { label: "Fouls", make: (r) => `${range(r, 5, 18)}` },
      { label: "Pass Accuracy %", make: (r) => `${range(r, 72, 92)}` },
    ],
  };

  const specs = labelsBySport[sport] ?? labelsBySport.basketball;

  return competitors.map((competitor, index) => {
    const random = rng(`${seed}-box-${index}`);
    return {
      team: competitor.team,
      groups: [
        {
          name: "Team stats",
          stats: specs.map((spec) => ({ label: spec.label, value: spec.make(random) })),
        },
      ],
    };
  });
}

function buildPlayerBox(league: LeagueId, competitors: Competitor[], seed: string): PlayerBoxGroup[] {
  const sport = LEAGUES[league].sport;

  const spec: Record<string, { name: string; columns: string[]; make: (r: () => number) => string[] }> = {
    football: {
      name: "Passing",
      columns: ["C/ATT", "YDS", "TD", "INT", "QBR"],
      make: (r) => [
        `${range(r, 14, 30)}/${range(r, 24, 42)}`,
        `${range(r, 150, 390)}`,
        `${range(r, 0, 4)}`,
        `${range(r, 0, 2)}`,
        `${range(r, 30, 95)}.${range(r, 0, 9)}`,
      ],
    },
    basketball: {
      name: "Starters",
      columns: ["MIN", "PTS", "REB", "AST", "FG"],
      make: (r) => [
        `${range(r, 24, 38)}`,
        `${range(r, 6, 34)}`,
        `${range(r, 1, 14)}`,
        `${range(r, 0, 11)}`,
        `${range(r, 3, 12)}-${range(r, 8, 22)}`,
      ],
    },
    baseball: {
      name: "Batting",
      columns: ["AB", "R", "H", "RBI", "AVG"],
      make: (r) => [
        `${range(r, 3, 5)}`,
        `${range(r, 0, 3)}`,
        `${range(r, 0, 4)}`,
        `${range(r, 0, 4)}`,
        `.${range(r, 210, 340)}`,
      ],
    },
    hockey: {
      name: "Skaters",
      columns: ["G", "A", "+/-", "SOG", "TOI"],
      make: (r) => [
        `${range(r, 0, 3)}`,
        `${range(r, 0, 3)}`,
        `${range(r, -2, 3)}`,
        `${range(r, 0, 8)}`,
        `${range(r, 12, 24)}:${`${range(r, 0, 59)}`.padStart(2, "0")}`,
      ],
    },
    soccer: {
      name: "Lineup",
      columns: ["G", "A", "SH", "PASS", "RATING"],
      make: (r) => [
        `${range(r, 0, 2)}`,
        `${range(r, 0, 2)}`,
        `${range(r, 0, 6)}`,
        `${range(r, 18, 92)}`,
        `${range(r, 6, 9)}.${range(r, 0, 9)}`,
      ],
    },
  };

  const config = spec[sport] ?? spec.basketball;

  return competitors.map((competitor, teamIndex) => {
    const roster = playersForTeam(league, competitor.team.abbreviation);
    const filled = [...roster];
    while (filled.length < 5) {
      filled.push(fallbackPlayer(league, competitor.team, filled.length + teamIndex * 10));
    }

    return {
      teamId: competitor.team.id,
      name: `${competitor.team.abbreviation} ${config.name}`,
      columns: config.columns,
      rows: filled.slice(0, 5).map((player, index) => ({
        player: toPlayerRef(player, league, competitor.team),
        values: config.make(rng(`${seed}-pbox-${teamIndex}-${index}`)),
      })),
    };
  });
}

function buildPlays(league: LeagueId, event: MatchEvent, seed: string): PlayItem[] {
  if (event.status.state === "pre") return [];
  const away = event.competitors.find((c) => c.homeAway === "away")!.team;
  const home = event.competitors.find((c) => c.homeAway === "home")!.team;
  const config = LEAGUES[league];

  let awayScore = 0;
  let homeScore = 0;

  return Array.from({ length: 14 }, (_, index) => {
    const random = rng(`${seed}-play-${index}`);
    const scoring = random() > 0.7;
    const team = pick(random, [away, home]);
    if (scoring) {
      const points = config.sport === "football" ? pick(random, [3, 7]) : config.sport === "basketball" ? pick(random, [2, 3]) : 1;
      if (team.id === away.id) awayScore += points;
      else homeScore += points;
    }

    return {
      id: `${seed}-play-${index}`,
      period: Math.min(config.regularPeriods, Math.floor(index / 4) + 1),
      clock: `${range(random, 0, 11)}:${`${range(random, 0, 59)}`.padStart(2, "0")}`,
      text: buildPlayText(league, random, away, home),
      scoringPlay: scoring,
      teamId: team.id,
      scoreAfter: `${awayScore}-${homeScore}`,
    } satisfies PlayItem;
  }).reverse();
}

function buildHeadToHead(league: LeagueId, event: MatchEvent, seed: string): HeadToHeadGame[] {
  if (!isMatch(event)) return [];
  const away = event.competitors.find((c) => c.homeAway === "away")!.team;
  const home = event.competitors.find((c) => c.homeAway === "home")!.team;

  return Array.from({ length: 4 }, (_, index) => {
    const random = rng(`${seed}-h2h-${index}`);
    const [min, max] = scoreRange(league);
    const date = new Date();
    date.setMonth(date.getMonth() - (index + 1) * 3);
    return {
      id: `${seed}-h2h-${index}`,
      date: date.toISOString(),
      summary: `${away.abbreviation} ${range(random, min, max)} — ${range(random, min, max)} ${home.abbreviation}`,
      league,
    };
  });
}

export function fixtureGameDetail(league: LeagueId, eventId: string): GameDetail | null {
  const event = findFixtureEvent(league, eventId);
  if (!event) return null;

  const seed = eventId;

  if (!isMatch(event)) {
    const dayOffset = Number(eventId.split("-").pop()) || 0;
    return {
      event,
      leaders: [],
      teamBox: [],
      playerBox: [],
      plays: [],
      news: fixtureNews(league).slice(0, 4),
      headToHead: [],
      comparison: [],
      injuries: [],
      fullLeaderboard: fixtureFullLeaderboard(league, dayOffset),
    };
  }

  const teamBox = buildTeamBox(league, event.competitors, seed);
  const comparison = (() => {
    const [away, home] = teamBox;
    if (!away || !home) return [];
    return away.groups[0].stats.map((stat, index) => ({
      label: stat.label,
      away: stat.value,
      home: home.groups[0].stats[index]?.value ?? "—",
    }));
  })();

  const injuries = event.competitors.flatMap((competitor, teamIndex) => {
    const random = rng(`${seed}-inj-${teamIndex}`);
    const roster = playersForTeam(league, competitor.team.abbreviation);
    if (!roster.length) return [];
    return [
      {
        teamId: competitor.team.id,
        player: pick(random, roster).name,
        status: pick(random, ["Questionable", "Out", "Probable", "Day-To-Day"]),
        detail: pick(random, ["Ankle", "Knee", "Hamstring", "Illness", "Shoulder"]),
      },
    ];
  });

  return {
    event,
    leaders: buildLeaders(league, event.competitors, seed),
    teamBox,
    playerBox: buildPlayerBox(league, event.competitors, seed),
    plays: buildPlays(league, event, seed),
    news: fixtureNews(league).slice(0, 4),
    headToHead: buildHeadToHead(league, event, seed),
    comparison,
    injuries,
  };
}

/** Fixture ids encode their own day offset, so lookups don't need an index. */
export function findFixtureEvent(league: LeagueId, eventId: string): SportEvent | null {
  for (const offset of [0, -1, 1, 2, -2, 3, 4, 5, 6, -3, -4, -5, -6, -7]) {
    const match = fixtureScoreboard(league, offset).find((event) => event.id === eventId);
    if (match) return match;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* News                                                                       */
/* -------------------------------------------------------------------------- */

const HEADLINE_TEMPLATES = [
  "{team} lean on late run to hold off {opp}",
  "What {player}'s breakout means for {team}'s ceiling",
  "Sources: {team} exploring deadline options",
  "{player} exits early — what we know",
  "Three takeaways from {team}'s statement win",
  "Power Rankings: {team} climb into the top five",
  "{opp} search for answers after another slow start",
];

export function fixtureNews(league: LeagueId, count = 8): NewsItem[] {
  const teams = FIXTURE_TEAMS[league];
  const players = FIXTURE_PLAYERS[league] ?? [];

  return Array.from({ length: count }, (_, index) => {
    const random = rng(`${league}-news-${index}`);
    const team = teams.length ? pick(random, teams) : { name: LEAGUES[league].label } as FixtureTeam;
    const opp = teams.length ? pick(random, teams) : { name: "the field" } as FixtureTeam;
    const player = players.length ? pick(random, players).name : pick(random, FIXTURE_GOLFERS);
    const published = new Date(Date.now() - index * 3.4 * 3_600_000).toISOString();

    const headline = pick(random, HEADLINE_TEMPLATES)
      .replace("{team}", team.name)
      .replace("{opp}", opp.name)
      .replace("{player}", player);

    return {
      id: `fx-news-${league}-${index}`,
      headline,
      description: `${LEAGUES[league].name} — analysis, reaction and what it means for the rest of the season.`,
      published,
      url: "#",
      source: "ESPN",
      league,
    } satisfies NewsItem;
  });
}

/* -------------------------------------------------------------------------- */
/* Teams, players, standings, search                                          */
/* -------------------------------------------------------------------------- */

export function fixtureTeamDetail(league: LeagueId, teamId: string): TeamDetail | null {
  const raw = FIXTURE_TEAMS[league].find((team) => team.id === teamId);
  if (!raw) return null;

  const team = toTeamRef(raw, league, rng(`${league}-${teamId}`));
  const random = rng(`${league}-${teamId}-detail`);
  const roster = playersForTeam(league, raw.abbreviation);
  const filled = [...roster];
  while (filled.length < 8) filled.push(fallbackPlayer(league, team, filled.length));

  const schedule = [-2, -1, 0, 1, 2, 3]
    .flatMap((offset) => fixtureScoreboard(league, offset))
    .filter((event) => isMatch(event) && event.competitors.some((c) => c.team.id === teamId))
    .slice(0, 8);

  const sport = LEAGUES[league].sport;
  const seasonStats: StatGroup[] = [
    {
      name: "Season averages",
      stats:
        sport === "basketball"
          ? [
              { label: "Points", abbreviation: "PPG", value: `${range(random, 105, 122)}.${range(random, 0, 9)}`, rank: range(random, 1, 30) },
              { label: "Rebounds", abbreviation: "RPG", value: `${range(random, 40, 48)}.${range(random, 0, 9)}`, rank: range(random, 1, 30) },
              { label: "Assists", abbreviation: "APG", value: `${range(random, 22, 30)}.${range(random, 0, 9)}`, rank: range(random, 1, 30) },
              { label: "Field Goal %", abbreviation: "FG%", value: `${range(random, 44, 51)}.${range(random, 0, 9)}`, rank: range(random, 1, 30) },
            ]
          : sport === "football"
            ? [
                { label: "Points/Game", abbreviation: "PPG", value: `${range(random, 17, 32)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
                { label: "Total Yards", abbreviation: "YDS", value: `${range(random, 300, 420)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
                { label: "Pass Yards", abbreviation: "PYDS", value: `${range(random, 180, 290)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
                { label: "Rush Yards", abbreviation: "RYDS", value: `${range(random, 85, 165)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
              ]
            : [
                { label: "Goals/Game", abbreviation: "GPG", value: `${range(random, 1, 4)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
                { label: "Goals Against", abbreviation: "GAA", value: `${range(random, 1, 3)}.${range(random, 0, 9)}`, rank: range(random, 1, 32) },
                { label: "Win %", abbreviation: "PCT", value: `.${range(random, 400, 720)}`, rank: range(random, 1, 32) },
              ],
    },
  ];

  return {
    team,
    standing: `${range(random, 1, 8)}${["st", "nd", "rd", "th"][Math.min(3, range(random, 0, 3))]} in division`,
    seasonStats,
    roster: filled.slice(0, 12).map((player) => toPlayerRef(player, league, team)),
    schedule,
    news: fixtureNews(league).slice(0, 5),
    leaders: buildLeaders(league, [{ team, homeAway: "home" }], `${league}-${teamId}`),
  };
}

export function fixturePlayerDetail(league: LeagueId, playerId: string): PlayerDetail | null {
  const raw = (FIXTURE_PLAYERS[league] ?? []).find((player) => player.id === playerId);
  if (!raw) return null;

  const teamRaw = FIXTURE_TEAMS[league].find((team) => team.abbreviation === raw.teamAbbr);
  const team = teamRaw ? toTeamRef(teamRaw, league, rng(`${league}-${teamRaw.id}`)) : undefined;
  const random = rng(`${league}-${playerId}-detail`);
  const sport = LEAGUES[league].sport;

  const columns =
    sport === "basketball"
      ? ["MIN", "PTS", "REB", "AST", "FG%"]
      : sport === "football"
        ? ["CMP", "YDS", "TD", "INT", "RTG"]
        : ["G", "A", "PTS", "SOG", "TOI"];

  const gameLog = Array.from({ length: 8 }, (_, index) => {
    const logRandom = rng(`${league}-${playerId}-log-${index}`);
    const opponent = pick(logRandom, FIXTURE_TEAMS[league]);
    const date = new Date();
    date.setDate(date.getDate() - (index + 1) * 3);
    return {
      opponent: `${logRandom() > 0.5 ? "vs" : "@"} ${opponent.abbreviation}`,
      date: date.toISOString(),
      columns,
      values: columns.map(() => `${range(logRandom, 1, 38)}`),
    };
  });

  return {
    player: toPlayerRef(raw, league, team),
    bio: [
      { label: "Position", value: raw.position },
      { label: "Jersey", value: `#${raw.jersey}` },
      { label: "Team", value: team?.displayName ?? "—" },
      { label: "Height", value: `${range(random, 5, 6)}' ${range(random, 0, 11)}"` },
      { label: "Weight", value: `${range(random, 165, 265)} lbs` },
      { label: "Experience", value: `${range(random, 1, 16)} yrs` },
    ],
    seasonStats: [
      {
        name: "2024-25 season",
        stats: columns.map((column) => ({
          label: column,
          abbreviation: column,
          value: `${range(random, 5, 34)}.${range(random, 0, 9)}`,
          rank: range(random, 1, 50),
        })),
      },
    ],
    gameLog,
    news: fixtureNews(league).slice(0, 4),
  };
}

export function fixtureStandings(league: LeagueId): StandingGroup[] {
  const teams = FIXTURE_TEAMS[league];
  if (!teams.length) return [];

  const rows = teams.map((raw) => {
    const random = rng(`${league}-standing-${raw.id}`);
    const wins = range(random, 20, 55);
    const losses = range(random, 12, 40);
    return {
      team: toTeamRef(raw, league, random),
      stats: [
        { label: "W", value: `${wins}` },
        { label: "L", value: `${losses}` },
        { label: "PCT", value: (wins / (wins + losses)).toFixed(3).replace(/^0/, "") },
        { label: "GB", value: `${range(random, 0, 14)}` },
      ],
    };
  });

  rows.sort((a, b) => Number(b.stats[2].value) - Number(a.stats[2].value));

  return [{ name: `${LEAGUES[league].label} standings`, columns: ["W", "L", "PCT", "GB"], rows }];
}

export function fixtureSearch(query: string, leagues: LeagueId[]): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const results: SearchResult[] = [];

  for (const league of leagues) {
    for (const player of FIXTURE_PLAYERS[league] ?? []) {
      if (player.name.toLowerCase().includes(needle)) {
        const team = FIXTURE_TEAMS[league].find((t) => t.abbreviation === player.teamAbbr);
        results.push({
          type: "player",
          id: player.id,
          league,
          title: player.name,
          subtitle: `${player.position} · ${team?.name ?? LEAGUES[league].label}`,
          href: `/player/${league}/${player.id}`,
        });
      }
    }

    for (const team of FIXTURE_TEAMS[league]) {
      const full = `${team.location} ${team.name}`.toLowerCase();
      if (full.includes(needle) || team.abbreviation.toLowerCase() === needle) {
        results.push({
          type: "team",
          id: team.id,
          league,
          title: `${team.location} ${team.name}`.trim(),
          subtitle: LEAGUES[league].label,
          href: `/team/${league}/${team.id}`,
        });
      }
    }

    if (LEAGUES[league].shape === "field") {
      for (const golfer of FIXTURE_GOLFERS) {
        if (golfer.toLowerCase().includes(needle)) {
          results.push({
            type: "player",
            id: golfer.replace(/\s+/g, "-").toLowerCase(),
            league,
            title: golfer,
            subtitle: "PGA Tour",
            href: `/scores?league=pga`,
          });
        }
      }
    }
  }

  // Players before teams — that's what people search for most.
  return results
    .sort((a, b) => (a.type === b.type ? 0 : a.type === "player" ? -1 : 1))
    .slice(0, 24);
}
