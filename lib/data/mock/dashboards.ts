import { MOCK_TEAMS, buildMockGames } from "@/lib/data/mock/fixtures";
import {
  MOCK_PERFORMANCES,
  MOCK_PLAYERS,
  getPerformancesForPlayer,
  getPlayerById,
} from "@/lib/data/mock/players";
import type {
  BenchmarkedMetric,
  FantasySeasonSummary,
  FantasyWeekPoint,
  League,
  TeamBenchmarkSplit,
  PlayerCareerSeason,
  PlayerPerformance,
  PlayerProfile,
  PlayerSplits,
  RankedMetric,
  SeasonRef,
  SplitContext,
  SplitWindow,
  StatSplit,
  Team,
  TeamPerformance,
  TeamProfile,
  TeamSeasonStats,
} from "@/lib/types";

const CURRENT_SEASON: SeasonRef = { id: "2025", label: "2025" };
const PRIOR_SEASONS: SeasonRef[] = [
  CURRENT_SEASON,
  { id: "2024", label: "2024" },
  { id: "2023", label: "2023" },
];

const NFL_OPPS = ["BUF", "DEN", "LV", "LAC", "CIN", "BAL", "MIA", "NYJ", "CHI", "GB"];
const NBA_OPPS = ["BOS", "NYK", "MIA", "MIL", "DEN", "LAL", "GSW", "PHX", "DAL", "OKC"];

const GAMES = buildMockGames();

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(13, 0, 0, 0);
  return d.toISOString();
}

function seeded(seed: number, min: number, max: number): number {
  const x = Math.sin(seed) * 10000;
  const frac = x - Math.floor(x);
  return Math.floor(min + frac * (max - min + 1));
}

function generatePerformance(
  player: PlayerProfile,
  index: number
): PlayerPerformance {
  const seed = hash(`${player.id}-${index}`);
  const opps = player.league === "NBA" ? NBA_OPPS : NFL_OPPS;
  const opp = opps[seed % opps.length];
  const homeAway: "home" | "away" = seed % 2 === 0 ? "home" : "away";
  const teamScore = seeded(seed + 1, 14, 38);
  const oppScore = seeded(seed + 2, 10, 35);
  const won = teamScore > oppScore;
  const date = daysAgo(index * 7 + (seed % 3));

  if (player.league === "NBA") {
    const pts = seeded(seed + 3, 18, 38);
    const reb = seeded(seed + 4, 3, 14);
    const ast = seeded(seed + 5, 2, 12);
    return {
      id: `gen-${player.id}-${index}`,
      playerId: player.id,
      date,
      opponentAbbr: opp,
      homeAway,
      teamScore,
      oppScore,
      won,
      primaryLine: `${pts} PTS, ${reb} REB, ${ast} AST`,
      fantasyPoints: Number((pts + reb * 1.2 + ast * 1.5).toFixed(1)),
      tags: pts >= 30 ? ["HOT"] : reb + ast >= 15 ? ["DOUBLE-DOUBLE"] : [],
      stats: {
        PTS: pts,
        REB: reb,
        AST: ast,
        FG: `${seeded(seed + 6, 6, 14)}/${seeded(seed + 7, 12, 24)}`,
        MIN: String(seeded(seed + 8, 28, 38)),
      },
    };
  }

  const pos = player.position;
  if (pos === "QB") {
    const yds = seeded(seed + 3, 180, 340);
    const td = seeded(seed + 4, 0, 4);
    const int = seeded(seed + 5, 0, 2);
    const cmp = seeded(seed + 6, 16, 30);
    const att = cmp + seeded(seed + 7, 4, 12);
    return {
      id: `gen-${player.id}-${index}`,
      playerId: player.id,
      date,
      opponentAbbr: opp,
      homeAway,
      teamScore,
      oppScore,
      won,
      primaryLine: `${cmp}/${att}, ${yds} YDS, ${td} TD${int ? `, ${int} INT` : ""}`,
      fantasyPoints: Number((yds * 0.04 + td * 4 - int * 2).toFixed(1)),
      tags: td >= 3 ? ["HOT", "TD"] : td >= 1 ? ["TD"] : [],
      stats: { CMP: String(cmp), ATT: String(att), YDS: yds, TD: td, INT: int },
    };
  }

  if (pos === "RB") {
    const rush = seeded(seed + 3, 45, 140);
    const car = seeded(seed + 4, 10, 24);
    const td = seeded(seed + 5, 0, 2);
    const rec = seeded(seed + 6, 1, 6);
    const recYds = seeded(seed + 7, 5, 55);
    return {
      id: `gen-${player.id}-${index}`,
      playerId: player.id,
      date,
      opponentAbbr: opp,
      homeAway,
      teamScore,
      oppScore,
      won,
      primaryLine: `${car} CAR, ${rush} YDS${td ? `, ${td} TD` : ""}${rec ? ` · ${rec} REC, ${recYds} YDS` : ""}`,
      fantasyPoints: Number((rush * 0.1 + td * 6 + rec + recYds * 0.1).toFixed(1)),
      tags: td >= 1 ? ["TD"] : rush >= 100 ? ["HOT"] : [],
      stats: { CAR: car, RUSH_YDS: rush, RUSH_TD: td, REC: rec, REC_YDS: recYds },
    };
  }

  // WR / TE default
  const rec = seeded(seed + 3, 3, 11);
  const yds = seeded(seed + 4, 28, 140);
  const td = seeded(seed + 5, 0, 2);
  const tgt = rec + seeded(seed + 6, 1, 5);
  return {
    id: `gen-${player.id}-${index}`,
    playerId: player.id,
    date,
    opponentAbbr: opp,
    homeAway,
    teamScore,
    oppScore,
    won,
    primaryLine: `${rec} REC, ${yds} YDS${td ? `, ${td} TD` : ""}`,
    fantasyPoints: Number((rec + yds * 0.1 + td * 6).toFixed(1)),
    tags: td >= 1 ? ["TD"] : yds >= 100 ? ["HOT"] : [],
    stats: { REC: rec, TGT: tgt, REC_YDS: yds, REC_TD: td },
  };
}

/** Merge curated performances with generated game log to reach ~12 games */
export function getExpandedPerformances(playerId: string): PlayerPerformance[] {
  const player = getPlayerById(playerId);
  if (!player) return [];

  const curated = getPerformancesForPlayer(playerId);
  const target = player.league === "NBA" ? 12 : 12;
  const needed = Math.max(0, target - curated.length);
  const generated: PlayerPerformance[] = [];
  for (let i = 0; i < needed; i++) {
    generated.push(generatePerformance(player, curated.length + i + 1));
  }

  return [...curated, ...generated].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

function avgNum(
  perfs: PlayerPerformance[],
  key: string
): number | null {
  const vals = perfs
    .map((p) => p.stats[key])
    .filter((v): v is number => typeof v === "number");
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function formatAvg(n: number | null, digits = 1): string {
  if (n === null) return "—";
  return n.toFixed(digits);
}

function sliceWindow(
  perfs: PlayerPerformance[],
  window: SplitWindow
): PlayerPerformance[] {
  if (window === "season") return perfs;
  const n = window === "L3" ? 3 : window === "L5" ? 5 : 10;
  return perfs.slice(0, n);
}

function filterContext(
  perfs: PlayerPerformance[],
  context: SplitContext
): PlayerPerformance[] {
  if (context === "all") return perfs;
  return perfs.filter((p) => p.homeAway === context);
}

function buildSplitRows(
  player: PlayerProfile,
  perfs: PlayerPerformance[]
): { label: string; value: string }[] {
  if (!perfs.length) return [{ label: "GP", value: "0" }];

  if (player.league === "NBA") {
    return [
      { label: "GP", value: String(perfs.length) },
      { label: "PPG", value: formatAvg(avgNum(perfs, "PTS")) },
      { label: "RPG", value: formatAvg(avgNum(perfs, "REB")) },
      { label: "APG", value: formatAvg(avgNum(perfs, "AST")) },
      {
        label: "FPTS",
        value: formatAvg(
          perfs.reduce((s, p) => s + (p.fantasyPoints ?? 0), 0) / perfs.length
        ),
      },
    ];
  }

  if (player.position === "QB") {
    return [
      { label: "GP", value: String(perfs.length) },
      { label: "YDS", value: formatAvg(avgNum(perfs, "YDS"), 0) },
      { label: "TD", value: formatAvg(avgNum(perfs, "TD"), 1) },
      { label: "INT", value: formatAvg(avgNum(perfs, "INT"), 1) },
      {
        label: "FPTS",
        value: formatAvg(
          perfs.reduce((s, p) => s + (p.fantasyPoints ?? 0), 0) / perfs.length
        ),
      },
    ];
  }

  if (player.position === "RB") {
    return [
      { label: "GP", value: String(perfs.length) },
      { label: "Rush", value: formatAvg(avgNum(perfs, "RUSH_YDS"), 0) },
      { label: "Rec", value: formatAvg(avgNum(perfs, "REC"), 1) },
      { label: "TD", value: formatAvg(avgNum(perfs, "RUSH_TD"), 1) },
      {
        label: "FPTS",
        value: formatAvg(
          perfs.reduce((s, p) => s + (p.fantasyPoints ?? 0), 0) / perfs.length
        ),
      },
    ];
  }

  return [
    { label: "GP", value: String(perfs.length) },
    { label: "Rec", value: formatAvg(avgNum(perfs, "REC"), 1) },
    { label: "Yds", value: formatAvg(avgNum(perfs, "REC_YDS"), 0) },
    { label: "TD", value: formatAvg(avgNum(perfs, "REC_TD"), 1) },
    {
      label: "FPTS",
      value: formatAvg(
        perfs.reduce((s, p) => s + (p.fantasyPoints ?? 0), 0) / perfs.length
      ),
    },
  ];
}

export function getPlayerSplits(playerId: string): PlayerSplits | null {
  const player = getPlayerById(playerId);
  if (!player) return null;
  const all = getExpandedPerformances(playerId);
  const windows: SplitWindow[] = ["L3", "L5", "L10", "season"];
  const contexts: SplitContext[] = ["all", "home", "away"];
  const splits: StatSplit[] = [];

  for (const window of windows) {
    for (const context of contexts) {
      const slice = filterContext(sliceWindow(all, window), context);
      splits.push({
        window,
        context,
        games: slice.length,
        rows: buildSplitRows(player, slice),
      });
    }
  }

  return { playerId, splits };
}

export function getPlayerFantasy(playerId: string): FantasySeasonSummary | null {
  const player = getPlayerById(playerId);
  if (!player) return null;
  const perfs = getExpandedPerformances(playerId);
  const weekly: FantasyWeekPoint[] = perfs
    .slice()
    .reverse()
    .map((p, i) => ({
      week: i + 1,
      label: `W${i + 1}`,
      points: p.fantasyPoints ?? 0,
      projected: Number(
        ((p.fantasyPoints ?? 12) * (0.85 + (hash(`${p.id}-proj`) % 30) / 100)).toFixed(1)
      ),
    }));

  const total = weekly.reduce((s, w) => s + w.points, 0);
  const onRoster = [
    "fp-1",
    "fp-2",
    "fp-3",
    "fp-4",
    "fp-5",
    "fp-6",
    "fp-7",
    "fp-8",
  ].includes(playerId);

  return {
    playerId,
    seasonId: CURRENT_SEASON.id,
    totalPoints: Number(total.toFixed(1)),
    avgPoints: weekly.length
      ? Number((total / weekly.length).toFixed(1))
      : 0,
    gamesPlayed: weekly.length,
    weekly,
    onRoster,
  };
}

export function getPlayerCareer(playerId: string): PlayerCareerSeason[] {
  const player = getPlayerById(playerId);
  if (!player) return [];

  return PRIOR_SEASONS.map((season, idx) => {
    const factor = 1 - idx * 0.06;
    const metrics = player.seasonStats.metrics.map((m) => {
      const num = parseFloat(m.value.replace(/,/g, ""));
      if (Number.isNaN(num)) return m;
      const scaled =
        m.value.includes("%") || m.label.includes("%")
          ? (num * factor).toFixed(1)
          : Number.isInteger(num)
            ? String(Math.round(num * factor))
            : (num * factor).toFixed(1);
      return { label: m.label, value: scaled };
    });
    return {
      season,
      teamAbbr: player.teamAbbr,
      gamesPlayed: Math.max(
        8,
        Math.round(player.seasonStats.gamesPlayed * (1 - idx * 0.05))
      ),
      metrics,
    };
  });
}

function teamMetrics(league: League, seed: number): RankedMetric[] {
  if (league === "NBA" || league === "CBB") {
    return [
      { label: "PPG", value: (108 + (seed % 20)).toFixed(1), rank: 1 + (seed % 12) },
      { label: "Opp PPG", value: (105 + (seed % 18)).toFixed(1), rank: 1 + (seed % 15) },
      { label: "Net", value: ((seed % 15) - 5).toFixed(1), rank: 1 + (seed % 10) },
      { label: "FG%", value: (44 + (seed % 8)).toFixed(1), rank: 1 + (seed % 14) },
    ];
  }
  return [
    { label: "PPG", value: (21 + (seed % 12)).toFixed(1), rank: 1 + (seed % 16) },
    { label: "Opp PPG", value: (18 + (seed % 14)).toFixed(1), rank: 1 + (seed % 18) },
    { label: "Yds/G", value: String(320 + (seed % 80)), rank: 1 + (seed % 14) },
    { label: "TO Diff", value: String((seed % 11) - 5), rank: 1 + (seed % 12) },
  ];
}

export function getTeamProfile(teamId: string): TeamProfile | null {
  const team = MOCK_TEAMS.find((t) => t.id === teamId);
  if (!team) return null;
  const seed = hash(teamId);
  const wins = 6 + (seed % 8);
  const losses = 3 + (seed % 6);
  const seasonStats: TeamSeasonStats = {
    seasonId: CURRENT_SEASON.id,
    wins,
    losses,
    streak: seed % 2 === 0 ? `W${1 + (seed % 4)}` : `L${1 + (seed % 3)}`,
    metrics: teamMetrics(team.league, seed),
  };

  const form: Array<"W" | "L" | "T"> = Array.from({ length: 5 }, (_, i) =>
    hash(`${teamId}-form-${i}`) % 3 === 0 ? "L" : "W"
  );

  return {
    team,
    season: CURRENT_SEASON,
    seasons: PRIOR_SEASONS,
    seasonStats,
    form,
  };
}

export function getTeamRoster(teamId: string): PlayerProfile[] {
  return MOCK_PLAYERS.filter((p) => p.teamId === teamId).sort((a, b) =>
    a.position.localeCompare(b.position)
  );
}

export function getTeamPerformances(teamId: string): TeamPerformance[] {
  const team = MOCK_TEAMS.find((t) => t.id === teamId);
  if (!team) return [];

  const fromGames = GAMES.filter(
    (g) =>
      (g.home_team_id === teamId || g.away_team_id === teamId) &&
      (g.status === "final" || g.status === "live")
  ).map((g) => {
    const isHome = g.home_team_id === teamId;
    const teamScore = isHome ? (g.home_score ?? 0) : (g.away_score ?? 0);
    const oppScore = isHome ? (g.away_score ?? 0) : (g.home_score ?? 0);
    const opp = isHome ? g.away_team : g.home_team;
    const won = teamScore > oppScore;
    return {
      id: `tp-${g.id}-${teamId}`,
      teamId,
      gameId: g.id,
      date: g.scheduled_date,
      opponentAbbr: opp?.abbreviation ?? "OPP",
      homeAway: (isHome ? "home" : "away") as "home" | "away",
      teamScore,
      oppScore,
      won,
      primaryLine: won
        ? `Won ${teamScore}-${oppScore}`
        : `Lost ${teamScore}-${oppScore}`,
      stats: {
        PTS: teamScore,
        OPP: oppScore,
        DIFF: teamScore - oppScore,
        YDS: teamYards(g.id, teamId, team.league),
        TO: teamTurnovers(g.id, teamId),
      },
    } satisfies TeamPerformance;
  });

  if (fromGames.length >= 5) {
    return fromGames.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  const seed = hash(teamId);
  const opps = team.league === "NBA" || team.league === "CBB" ? NBA_OPPS : NFL_OPPS;
  const generated: TeamPerformance[] = Array.from({ length: 8 }, (_, i) => {
    const ts = seeded(seed + i * 3, 14, 38);
    const os = seeded(seed + i * 3 + 1, 10, 35);
    const won = ts > os;
    return {
      id: `tp-gen-${teamId}-${i}`,
      teamId,
      date: daysAgo(i * 7 + 1),
      opponentAbbr: opps[(seed + i) % opps.length],
      homeAway: (i % 2 === 0 ? "home" : "away") as "home" | "away",
      teamScore: ts,
      oppScore: os,
      won,
      primaryLine: won ? `Won ${ts}-${os}` : `Lost ${ts}-${os}`,
      stats: {
        PTS: ts,
        OPP: os,
        DIFF: ts - os,
        YDS: teamYards(`gen-${i}`, teamId, team.league),
        TO: teamTurnovers(`gen-${i}`, teamId),
      },
    };
  });

  return [...fromGames, ...generated]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 12);
}

/* -------------------------------------------------------------------------- */
/* League benchmarks                                                          */
/* -------------------------------------------------------------------------- */

/** Deterministic per-game yardage, scaled to the sport. */
function teamYards(gameKey: string, teamId: string, league: League): number {
  const seed = hash(`${gameKey}-${teamId}-yds`);
  return league === "NBA" || league === "CBB"
    ? seeded(seed, 88, 124)
    : seeded(seed, 210, 470);
}

/** Deterministic per-game giveaways. */
function teamTurnovers(gameKey: string, teamId: string): number {
  return seeded(hash(`${gameKey}-${teamId}-to`), 0, 4);
}

interface MetricSpec {
  key: string;
  label: string;
  higherIsBetter: boolean;
  /** Average across a slice of games. */
  compute: (games: TeamPerformance[]) => number;
  format: (value: number) => string;
}

const oneDp = (value: number) => value.toFixed(1);

/**
 * The metrics the benchmark panel compares. Every one is derived from the same
 * per-game records the rest of the page uses, so the panel can never disagree
 * with the game log sitting next to it.
 */
const TEAM_METRIC_SPECS: MetricSpec[] = [
  {
    key: "ppg",
    label: "Points scored",
    higherIsBetter: true,
    compute: (g) => avg(g.map((p) => p.teamScore)),
    format: oneDp,
  },
  {
    key: "oppg",
    label: "Points allowed",
    // Lower is better — the flag that stops a good defence reading as a flaw.
    higherIsBetter: false,
    compute: (g) => avg(g.map((p) => p.oppScore)),
    format: oneDp,
  },
  {
    key: "diff",
    label: "Point margin",
    higherIsBetter: true,
    compute: (g) => avg(g.map((p) => p.teamScore - p.oppScore)),
    format: (v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)),
  },
  {
    key: "winpct",
    label: "Win %",
    higherIsBetter: true,
    compute: (g) => (g.length ? (g.filter((p) => p.won).length / g.length) * 100 : 0),
    format: (v) => `${Math.round(v)}%`,
  },
  {
    key: "yds",
    label: "Yards / game",
    higherIsBetter: true,
    compute: (g) => avg(g.map((p) => Number(p.stats.YDS ?? 0))),
    format: (v) => Math.round(v).toString(),
  },
  {
    key: "to",
    label: "Turnovers",
    higherIsBetter: false,
    compute: (g) => avg(g.map((p) => Number(p.stats.TO ?? 0))),
    format: oneDp,
  },
];

function avg(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function sliceForWindow(
  games: TeamPerformance[],
  window: SplitWindow
): TeamPerformance[] {
  if (window === "season") return games;
  const n = window === "L3" ? 3 : window === "L5" ? 5 : 10;
  return games.slice(0, n);
}

/**
 * Benchmarks a team against every other team in its league, per window.
 *
 * Percentile — not raw deviation — drives bar length. "+3 yards" and "+1 point"
 * are not visually comparable quantities, so a deviation-scaled bar would make
 * unlike metrics look alike. Percentile puts every row on one scale.
 */
export function getTeamBenchmarks(teamId: string): TeamBenchmarkSplit[] {
  const profile = getTeamProfile(teamId);
  if (!profile) return [];

  const league = profile.team.league;
  const leagueTeams = MOCK_TEAMS.filter((t) => t.league === league);
  const perfsByTeam = new Map<string, TeamPerformance[]>(
    leagueTeams.map((t) => [t.id, getTeamPerformances(t.id)])
  );

  const windows: SplitWindow[] = ["L3", "L5", "L10", "season"];

  return windows.map((window) => {
    const own = sliceForWindow(perfsByTeam.get(teamId) ?? [], window);

    const metrics = TEAM_METRIC_SPECS.map((spec) => {
      // Every team's value for this metric, so rank and average are real.
      const leagueValues = leagueTeams.map((t) =>
        spec.compute(sliceForWindow(perfsByTeam.get(t.id) ?? [], window))
      );

      const value = spec.compute(own);
      const leagueAverage = avg(leagueValues);

      // Rank 1 = best, respecting direction.
      const sorted = [...leagueValues].sort((a, b) =>
        spec.higherIsBetter ? b - a : a - b
      );
      const rank = sorted.findIndex((v) => v === value) + 1;

      /*
       * Mid-rank percentile: ties count as half.
       *
       * Counting only strictly-worse teams puts a team that sits exactly on the
       * league average below the 50th percentile, so the bar would point the
       * wrong way while the row reads "19.6 vs league average 19.6". Splitting
       * ties is the standard fix and makes average land on average.
       */
      const beaten = leagueValues.filter((v) =>
        spec.higherIsBetter ? value > v : value < v
      ).length;
      const tied = leagueValues.filter((v) => v === value).length - 1;
      const percentile =
        leagueValues.length > 1
          ? ((beaten + tied / 2) / (leagueValues.length - 1)) * 100
          : 50;

      return {
        key: spec.key,
        label: spec.label,
        value,
        display: spec.format(value),
        leagueAverage,
        leagueAverageDisplay: spec.format(leagueAverage),
        percentile: Math.max(0, Math.min(100, percentile)),
        rank: rank > 0 ? rank : leagueValues.length,
        teamsInLeague: leagueValues.length,
        higherIsBetter: spec.higherIsBetter,
      } satisfies BenchmarkedMetric;
    });

    return { window, games: own.length, metrics };
  });
}

export function getTeamSplits(teamId: string): StatSplit[] {
  const profile = getTeamProfile(teamId);
  const perfs = getTeamPerformances(teamId);
  if (!profile) return [];

  const windows: SplitWindow[] = ["L3", "L5", "L10", "season"];
  const contexts: SplitContext[] = ["all", "home", "away"];
  const splits: StatSplit[] = [];

  for (const window of windows) {
    for (const context of contexts) {
      let slice = perfs;
      if (window !== "season") {
        const n = window === "L3" ? 3 : window === "L5" ? 5 : 10;
        slice = slice.slice(0, n);
      }
      if (context !== "all") {
        slice = slice.filter((p) => p.homeAway === context);
      }
      const avgPts =
        slice.length === 0
          ? 0
          : slice.reduce((s, p) => s + p.teamScore, 0) / slice.length;
      const avgOpp =
        slice.length === 0
          ? 0
          : slice.reduce((s, p) => s + p.oppScore, 0) / slice.length;
      const wins = slice.filter((p) => p.won).length;
      splits.push({
        window,
        context,
        games: slice.length,
        rows: [
          { label: "GP", value: String(slice.length) },
          { label: "W-L", value: `${wins}-${slice.length - wins}` },
          { label: "PPG", value: avgPts.toFixed(1) },
          { label: "Opp", value: avgOpp.toFixed(1) },
          { label: "Diff", value: (avgPts - avgOpp).toFixed(1) },
        ],
      });
    }
  }

  return splits;
}

export function getComparePlayerMetrics(playerId: string): RankedMetric[] {
  const player = getPlayerById(playerId);
  if (!player) return [];
  const fantasy = getPlayerFantasy(playerId);
  const base: RankedMetric[] = player.seasonStats.metrics.map((m, i) => ({
    ...m,
    rank: 1 + ((hash(playerId + m.label) + i) % 20),
  }));
  if (fantasy) {
    base.push(
      { label: "FPTS/G", value: String(fantasy.avgPoints), rank: 1 + (hash(playerId) % 15) },
      { label: "FPTS", value: String(fantasy.totalPoints) }
    );
  }
  return base;
}

export function getCompareTeamMetrics(teamId: string): RankedMetric[] {
  const profile = getTeamProfile(teamId);
  if (!profile) return [];
  return [
    {
      label: "Record",
      value: `${profile.seasonStats.wins}-${profile.seasonStats.losses}`,
    },
    ...profile.seasonStats.metrics,
  ];
}

export function listTeamsForCompare(league?: League): Team[] {
  if (!league) return MOCK_TEAMS.filter((t) => t.league === "NFL" || t.league === "NBA");
  return MOCK_TEAMS.filter((t) => t.league === league);
}

export function listPlayersForCompare(league?: League): PlayerProfile[] {
  if (!league) return MOCK_PLAYERS;
  return MOCK_PLAYERS.filter((p) => p.league === league);
}

/** Ensure curated MOCK_PERFORMANCES stays available for box scores */
export { MOCK_PERFORMANCES };
