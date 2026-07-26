import { MOCK_TEAMS, getMockGames } from "@/lib/data/mock/fixtures";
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
  PlayerAverageGroup,
  PlayerAverageRow,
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

const GAMES = getMockGames();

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
  const player = resolvePlayer(playerId);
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
  const player = resolvePlayer(playerId);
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
  const player = resolvePlayer(playerId);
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
  const player = resolvePlayer(playerId);
  if (!player) return [];

  const baseMetrics =
    player.seasonStats.metrics.length > 0
      ? player.seasonStats.metrics
      : syntheticPositionMetrics(
          player.position,
          player.league,
          hash(player.id)
        );

  return PRIOR_SEASONS.map((season, idx) => {
    const factor = 1 - idx * 0.06;
    const scaled = baseMetrics.map((m) => {
      const num = parseMetricValue(m.value);
      if (num === null) return { label: m.label, value: m.value };
      const next =
        m.value.includes("%") || m.label.includes("%")
          ? (num * factor).toFixed(1)
          : Number.isInteger(num) && !m.value.includes(".")
            ? String(Math.round(num * factor))
            : (num * factor).toFixed(1);
      // Preserve thousands separators on yardage-style totals.
      if (m.value.includes(",") && !next.includes(".")) {
        return {
          label: m.label,
          value: Number(next).toLocaleString("en-US"),
        };
      }
      return { label: m.label, value: next };
    });

    return {
      season,
      teamAbbr: player.teamAbbr,
      gamesPlayed: Math.max(
        8,
        Math.round(player.seasonStats.gamesPlayed * (1 - idx * 0.05))
      ),
      metrics: rankMetricsAmongPosition(player, scaled, season.id),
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

/* -------------------------------------------------------------------------- */
/* Roster depth                                                               */
/* -------------------------------------------------------------------------- */
/*
 * The curated catalogue holds 18 players across 36 teams — one to three each,
 * which is fine for a fantasy strip but leaves a team page showing a two-man
 * roster and a player-averages table with a single row. These fill each roster
 * out to a believable depth chart so the page can actually be judged.
 *
 * Generated deterministically from the team id and slot, so a given team always
 * has the same players and their averages never reshuffle.
 */

const FIRST_NAMES = ["Marcus", "Devin", "Cole", "Jaylen", "Trey", "Andre", "Malik", "Evan", "Chris", "Tyler", "Isaiah", "Brandon"];
const LAST_NAMES = ["Reed", "Barnes", "Ellis", "Nolan", "Vance", "Pierce", "Hayes", "Quinn", "Sutton", "Grant", "Boyd", "Marsh"];

const FOOTBALL_SLOTS = ["QB", "RB", "RB", "WR", "WR", "WR", "TE"];
const HOOPS_SLOTS = ["PG", "SG", "SF", "PF", "C", "G", "F"];

/** Position-typical season lines so synthetic depth charts can be ranked. */
function syntheticPositionMetrics(
  position: string,
  league: League,
  seed: number
): RankedMetric[] {
  if (isHoops(league)) {
    return [
      { label: "PPG", value: (12 + (seed % 16) + (seed % 10) / 10).toFixed(1) },
      { label: "RPG", value: (3 + (seed % 9) + (seed % 10) / 10).toFixed(1) },
      { label: "APG", value: (2 + (seed % 7) + (seed % 10) / 10).toFixed(1) },
      { label: "FG%", value: (42 + (seed % 12) + (seed % 10) / 10).toFixed(1) },
    ];
  }

  switch (position) {
    case "QB":
      return [
        {
          label: "Pass Yds",
          value: (2400 + (seed % 1600)).toLocaleString("en-US"),
        },
        { label: "TD", value: String(12 + (seed % 24)) },
        { label: "INT", value: String(4 + (seed % 12)) },
        { label: "Rating", value: (78 + (seed % 40) + (seed % 10) / 10).toFixed(1) },
      ];
    case "RB":
      return [
        {
          label: "Rush Yds",
          value: (400 + (seed % 1100)).toLocaleString("en-US"),
        },
        { label: "Rush TD", value: String(2 + (seed % 12)) },
        { label: "Rec", value: String(10 + (seed % 50)) },
        { label: "YPC", value: (3.4 + (seed % 30) / 10).toFixed(1) },
      ];
    case "TE":
      return [
        { label: "Rec", value: String(20 + (seed % 55)) },
        {
          label: "Rec Yds",
          value: (250 + (seed % 700)).toLocaleString("en-US"),
        },
        { label: "TD", value: String(1 + (seed % 9)) },
        { label: "Y/R", value: (8 + (seed % 50) / 10).toFixed(1) },
      ];
    default:
      // WR and anything else skill
      return [
        { label: "Rec", value: String(25 + (seed % 70)) },
        {
          label: "Rec Yds",
          value: (300 + (seed % 900)).toLocaleString("en-US"),
        },
        { label: "TD", value: String(1 + (seed % 12)) },
        { label: "Y/R", value: (9 + (seed % 60) / 10).toFixed(1) },
      ];
  }
}

function syntheticPlayer(team: Team, position: string, slot: number): PlayerProfile {
  const seed = hash(`${team.id}-${position}-${slot}`);
  // Hash the surname off a different string rather than shifting the same
  // seed: adjacent slots produce near-identical seeds, so a bit-shift gave
  // every receiver on a roster the same last name.
  const lastSeed = hash(`${position}-${slot}-${team.id}-surname`);
  const name = `${FIRST_NAMES[seed % FIRST_NAMES.length]} ${
    LAST_NAMES[lastSeed % LAST_NAMES.length]
  }`;

  return {
    id: `syn-${team.id}-${position}-${slot}`,
    name,
    shortName: `${name[0]}. ${name.split(" ")[1]}`,
    position,
    league: team.league,
    teamId: team.id,
    teamAbbr: team.abbreviation,
    teamLogo: team.logo_url,
    jersey: String(seeded(seed, 1, 89)),
    seasonStats: {
      gamesPlayed: 12,
      metrics: syntheticPositionMetrics(position, team.league, seed),
    },
  };
}

/** Built once at module load so ids are stable across every lookup. */
const SYNTHETIC_PLAYERS: PlayerProfile[] = MOCK_TEAMS.flatMap((team) => {
  const curated = MOCK_PLAYERS.filter((p) => p.teamId === team.id);
  const slots = isHoops(team.league) ? HOOPS_SLOTS : FOOTBALL_SLOTS;

  // Only fill positions the curated roster is short on, so real players keep
  // their spot at the top of the depth chart.
  const taken = new Map<string, number>();
  for (const player of curated) {
    taken.set(player.position, (taken.get(player.position) ?? 0) + 1);
  }

  return slots.flatMap((position, index) => {
    const used = taken.get(position) ?? 0;
    if (used > 0) {
      taken.set(position, used - 1);
      return [];
    }
    return [syntheticPlayer(team, position, index)];
  });
});

const SYNTHETIC_BY_ID = new Map(SYNTHETIC_PLAYERS.map((p) => [p.id, p]));

/** Curated players first, then generated depth. */
export function resolvePlayer(id: string): PlayerProfile | null {
  return getPlayerById(id) ?? SYNTHETIC_BY_ID.get(id) ?? null;
}

/* -------------------------------------------------------------------------- */
/* Positional ranking                                                         */
/* -------------------------------------------------------------------------- */

function parseMetricValue(value: string): number | null {
  const cleaned = value.replace(/,/g, "").replace(/%/g, "").trim();
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** INT / turnovers: lower is better. Everything else: higher is better. */
function metricHigherIsBetter(label: string): boolean {
  const l = label.toUpperCase().trim();
  if (l === "INT" || l.endsWith(" INT") || l.includes("INT/")) return false;
  if (l === "TO" || l === "TOV" || l.includes("TURNOVER")) return false;
  return true;
}

function targetPositionPoolSize(league: League, position: string): number {
  if (isHoops(league)) return 30;
  switch (position) {
    case "QB":
      return 32;
    case "RB":
      return 48;
    case "WR":
      return 64;
    case "TE":
      return 32;
    default:
      return 32;
  }
}

function allPlayersInCatalog(): PlayerProfile[] {
  return [...MOCK_PLAYERS, ...SYNTHETIC_PLAYERS];
}

/**
 * Mid-rank percentile among a peer pool (ties count as half).
 * Same formula as team league benchmarks so average lands near 50.
 */
function rankAmongValues(
  value: number,
  pool: number[],
  higherIsBetter: boolean
): { rank: number; percentile: number } {
  const sorted = [...pool].sort((a, b) =>
    higherIsBetter ? b - a : a - b
  );
  const rank = sorted.findIndex((v) => v === value) + 1;
  const beaten = pool.filter((v) =>
    higherIsBetter ? value > v : value < v
  ).length;
  const tied = pool.filter((v) => v === value).length - 1;
  const percentile =
    pool.length > 1
      ? ((beaten + Math.max(0, tied) / 2) / (pool.length - 1)) * 100
      : 50;

  return {
    rank: rank > 0 ? rank : pool.length,
    percentile: Math.max(0, Math.min(100, percentile)),
  };
}

/**
 * Build a peer value pool for one metric among same-league, same-position
 * players. Pads to a realistic league-sized pool so ranks read as "among QBs"
 * rather than "among the 3 curated QBs we happen to have".
 */
function peerValuesForMetric(
  player: PlayerProfile,
  label: string,
  ownValue: number,
  seasonId: string
): number[] {
  const peers = allPlayersInCatalog().filter(
    (p) => p.league === player.league && p.position === player.position
  );

  const values: number[] = [];
  for (const peer of peers) {
    const metric = peer.seasonStats.metrics.find((m) => m.label === label);
    if (!metric) continue;
    const n = parseMetricValue(metric.value);
    if (n === null) continue;
    // Season salt: prior seasons drift peer lines slightly so career ranks move.
    const seasonShift =
      seasonId === CURRENT_SEASON.id
        ? 1
        : 1 - (hash(`${peer.id}-${seasonId}-${label}`) % 12) / 100;
    values.push(n * seasonShift);
  }

  // Always include this player's own (already season-scaled) value.
  if (!values.includes(ownValue)) {
    values.push(ownValue);
  }

  const target = targetPositionPoolSize(player.league, player.position);
  if (values.length >= target) return values;

  const base = avg(values.length ? values : [ownValue]);
  let i = 0;
  while (values.length < target) {
    const noise =
      (seeded(hash(`${player.position}-${label}-${seasonId}-pad-${i}`), -25, 25) /
        100) *
      base;
    values.push(Math.max(0, base + noise));
    i += 1;
  }
  return values;
}

/** Attach positional rank + percentile to a metric list for one season. */
export function rankMetricsAmongPosition(
  player: PlayerProfile,
  metrics: { label: string; value: string }[],
  seasonId: string = CURRENT_SEASON.id
): RankedMetric[] {
  return metrics.map((m) => {
    const numeric = parseMetricValue(m.value);
    if (numeric === null) {
      return { label: m.label, value: m.value };
    }

    const higherIsBetter = metricHigherIsBetter(m.label);
    const pool = peerValuesForMetric(player, m.label, numeric, seasonId);
    const { rank, percentile } = rankAmongValues(
      numeric,
      pool,
      higherIsBetter
    );

    return {
      label: m.label,
      value: m.value,
      rank,
      percentile,
      poolSize: pool.length,
      higherIsBetter,
    };
  });
}

/** Ranking is pure given mock roster — cache so list → detail doesn't recompute. */
const enrichedPlayerCache = new Map<string, PlayerProfile>();

/** Profile with current-season metrics ranked among position peers. */
export function getEnrichedPlayer(id: string): PlayerProfile | null {
  const hit = enrichedPlayerCache.get(id);
  if (hit) return hit;

  const player = resolvePlayer(id);
  if (!player) return null;

  const team = MOCK_TEAMS.find((t) => t.id === player.teamId);
  const baseMetrics =
    player.seasonStats.metrics.length > 0
      ? player.seasonStats.metrics
      : syntheticPositionMetrics(
          player.position,
          player.league,
          hash(player.id)
        );

  const enriched: PlayerProfile = {
    ...player,
    teamColor: team?.color ?? player.teamColor,
    teamAlternateColor: team?.alternate_color ?? player.teamAlternateColor,
    teamLogo: player.teamLogo ?? team?.logo_url,
    seasonStats: {
      ...player.seasonStats,
      metrics: rankMetricsAmongPosition(player, baseMetrics, CURRENT_SEASON.id),
    },
  };
  enrichedPlayerCache.set(id, enriched);
  return enriched;
}

const rosterCache = new Map<string, PlayerProfile[]>();

export function getTeamRoster(teamId: string): PlayerProfile[] {
  const hit = rosterCache.get(teamId);
  if (hit) return hit;

  const curated = MOCK_PLAYERS.filter((p) => p.teamId === teamId);
  const generated = SYNTHETIC_PLAYERS.filter((p) => p.teamId === teamId);
  const roster = [...curated, ...generated].sort((a, b) =>
    a.position.localeCompare(b.position)
  );
  rosterCache.set(teamId, roster);
  return roster;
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
        ...teamBoxScore(g.id, teamId, team.league),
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
        ...teamBoxScore(`gen-${i}`, teamId, team.league),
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

function isHoops(league: League): boolean {
  return league === "NBA" || league === "CBB";
}

/**
 * Deterministic per-game team box score.
 *
 * Seeded off the game and team, so a given matchup always produces the same
 * line and the benchmark panel never reshuffles between renders. Football and
 * basketball get genuinely different stat sets — an NBA team should never be
 * asked about rushing yards.
 */
function teamBoxScore(
  gameKey: string,
  teamId: string,
  league: League
): Record<string, number> {
  const s = (salt: string, min: number, max: number) =>
    seeded(hash(`${gameKey}-${teamId}-${salt}`), min, max);

  if (isHoops(league)) {
    return {
      FG_PCT: s("fg", 41, 53),
      TP_PCT: s("3p", 29, 42),
      REB: s("reb", 34, 52),
      AST: s("ast", 18, 33),
      TO: s("to", 8, 18),
      OPP_FG_PCT: s("ofg", 41, 53),
      STL: s("stl", 4, 12),
      BLK: s("blk", 2, 8),
      OPP_REB: s("oreb", 34, 52),
    };
  }

  const passYds = s("pass", 120, 340);
  const rushYds = s("rush", 45, 190);
  return {
    PASS_YDS: passYds,
    RUSH_YDS: rushYds,
    YDS: passYds + rushYds,
    PLAYS: s("plays", 52, 78),
    TOP: s("top", 1500, 2100), // seconds of possession
    TO: s("to", 0, 4),
    SACKS: s("sacks", 0, 6),
    TAKEAWAYS: s("takeaways", 0, 4),
    OPP_PASS_YDS: s("opass", 120, 340),
    OPP_RUSH_YDS: s("orush", 45, 190),
    OPP_TD: s("otd", 1, 5),
  };
}

/** Which half of the ball a metric describes. */
export type MetricGroup = "offense" | "defense";

interface MetricSpec {
  key: string;
  label: string;
  /** Dense header used in the compact grid. */
  short: string;
  group: MetricGroup;
  higherIsBetter: boolean;
  /** Average across a slice of games. */
  compute: (games: TeamPerformance[]) => number;
  format: (value: number) => string;
}

const oneDp = (value: number) => value.toFixed(1);
const whole = (value: number) => Math.round(value).toString();
const stat = (key: string) => (g: TeamPerformance[]) =>
  avg(g.map((p) => Number(p.stats[key] ?? 0)));

/** mm:ss from seconds — time of possession reads wrong as a decimal. */
function clock(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

const FOOTBALL_SPECS: MetricSpec[] = [
  { key: "ppg", label: "Points / game", short: "PPG", group: "offense", higherIsBetter: true, compute: (g) => avg(g.map((p) => p.teamScore)), format: oneDp },
  { key: "pyds", label: "Passing yards", short: "PYDS", group: "offense", higherIsBetter: true, compute: stat("PASS_YDS"), format: whole },
  { key: "ruyds", label: "Rushing yards", short: "RUYDS", group: "offense", higherIsBetter: true, compute: stat("RUSH_YDS"), format: whole },
  { key: "top", label: "Time of possession", short: "TOP", group: "offense", higherIsBetter: true, compute: stat("TOP"), format: clock },
  {
    key: "ypp",
    label: "Yards per play",
    short: "YPP",
    group: "offense",
    higherIsBetter: true,
    // Ratio of averages, not the average of per-game ratios — a low-play game
    // would otherwise carry the same weight as a long one.
    compute: (g) => {
      const yds = avg(g.map((p) => Number(p.stats.YDS ?? 0)));
      const plays = avg(g.map((p) => Number(p.stats.PLAYS ?? 0)));
      return plays > 0 ? yds / plays : 0;
    },
    format: (v) => v.toFixed(2),
  },
  { key: "to", label: "Turnovers", short: "TO", group: "offense", higherIsBetter: false, compute: stat("TO"), format: oneDp },

  { key: "oppg", label: "Points allowed", short: "OPPG", group: "defense", higherIsBetter: false, compute: (g) => avg(g.map((p) => p.oppScore)), format: oneDp },
  { key: "opyds", label: "Pass yards allowed", short: "OPYDS", group: "defense", higherIsBetter: false, compute: stat("OPP_PASS_YDS"), format: whole },
  { key: "oruyds", label: "Rush yards allowed", short: "ORUYDS", group: "defense", higherIsBetter: false, compute: stat("OPP_RUSH_YDS"), format: whole },
  { key: "otd", label: "TDs allowed", short: "OTD", group: "defense", higherIsBetter: false, compute: stat("OPP_TD"), format: oneDp },
  { key: "sacks", label: "Sacks", short: "SACKS", group: "defense", higherIsBetter: true, compute: stat("SACKS"), format: oneDp },
  { key: "takeaways", label: "Takeaways", short: "TAKE", group: "defense", higherIsBetter: true, compute: stat("TAKEAWAYS"), format: oneDp },
];

const HOOPS_SPECS: MetricSpec[] = [
  { key: "ppg", label: "Points / game", short: "PPG", group: "offense", higherIsBetter: true, compute: (g) => avg(g.map((p) => p.teamScore)), format: oneDp },
  { key: "fg", label: "Field goal %", short: "FG%", group: "offense", higherIsBetter: true, compute: stat("FG_PCT"), format: (v) => `${v.toFixed(1)}%` },
  { key: "tp", label: "Three point %", short: "3P%", group: "offense", higherIsBetter: true, compute: stat("TP_PCT"), format: (v) => `${v.toFixed(1)}%` },
  { key: "reb", label: "Rebounds", short: "REB", group: "offense", higherIsBetter: true, compute: stat("REB"), format: oneDp },
  { key: "ast", label: "Assists", short: "AST", group: "offense", higherIsBetter: true, compute: stat("AST"), format: oneDp },
  { key: "to", label: "Turnovers", short: "TO", group: "offense", higherIsBetter: false, compute: stat("TO"), format: oneDp },

  { key: "oppg", label: "Points allowed", short: "OPPG", group: "defense", higherIsBetter: false, compute: (g) => avg(g.map((p) => p.oppScore)), format: oneDp },
  { key: "ofg", label: "Opp field goal %", short: "OFG%", group: "defense", higherIsBetter: false, compute: stat("OPP_FG_PCT"), format: (v) => `${v.toFixed(1)}%` },
  { key: "oreb", label: "Opp rebounds", short: "OREB", group: "defense", higherIsBetter: false, compute: stat("OPP_REB"), format: oneDp },
  { key: "stl", label: "Steals", short: "STL", group: "defense", higherIsBetter: true, compute: stat("STL"), format: oneDp },
  { key: "blk", label: "Blocks", short: "BLK", group: "defense", higherIsBetter: true, compute: stat("BLK"), format: oneDp },
  { key: "margin", label: "Point margin", short: "DIFF", group: "defense", higherIsBetter: true, compute: (g) => avg(g.map((p) => p.teamScore - p.oppScore)), format: (v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)) },
];

function metricSpecsFor(league: League): MetricSpec[] {
  return isHoops(league) ? HOOPS_SPECS : FOOTBALL_SPECS;
}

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
 *
 * League-wide perf matrix is the expensive part — cache per team id (mock is
 * immutable for the process lifetime).
 */
const teamBenchmarksCache = new Map<string, TeamBenchmarkSplit[]>();

export function getTeamBenchmarks(teamId: string): TeamBenchmarkSplit[] {
  const cached = teamBenchmarksCache.get(teamId);
  if (cached) return cached;

  const profile = getTeamProfile(teamId);
  if (!profile) return [];

  const league = profile.team.league;
  const leagueTeams = MOCK_TEAMS.filter((t) => t.league === league);
  const perfsByTeam = new Map<string, TeamPerformance[]>(
    leagueTeams.map((t) => [t.id, getTeamPerformances(t.id)])
  );

  const windows: SplitWindow[] = ["L3", "L5", "L10", "season"];

  const result = windows.map((window) => {
    const own = sliceForWindow(perfsByTeam.get(teamId) ?? [], window);

    const metrics = metricSpecsFor(league).map((spec) => {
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
        short: spec.short,
        group: spec.group,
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

  teamBenchmarksCache.set(teamId, result);
  return result;
}

/* -------------------------------------------------------------------------- */
/* Player averages                                                            */
/* -------------------------------------------------------------------------- */

interface AverageColumn {
  key: string;
  label: string;
  full: string;
  /** Derived from several stats rather than a single key. */
  derive?: (perfs: PlayerPerformance[]) => string;
  digits?: number;
}

interface GroupSpec {
  group: string;
  positions: string[];
  columns: AverageColumn[];
}

function num(perfs: PlayerPerformance[], key: string): number | null {
  const values = perfs
    .map((p) => Number(p.stats[key]))
    .filter((v) => Number.isFinite(v));
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

const FOOTBALL_GROUPS: GroupSpec[] = [
  {
    group: "Passing",
    positions: ["QB"],
    columns: [
      {
        key: "CMP_ATT",
        label: "C/ATT",
        full: "Completions per attempt",
        // A ratio of two averages; averaging "16/28" strings is meaningless.
        derive: (p) => {
          const cmp = num(p, "CMP");
          const att = num(p, "ATT");
          return cmp === null || att === null
            ? "—"
            : `${cmp.toFixed(1)}/${att.toFixed(1)}`;
        },
      },
      { key: "YDS", label: "PYDS", full: "Passing yards per game", digits: 1 },
      { key: "TD", label: "TD", full: "Passing touchdowns per game", digits: 1 },
      { key: "INT", label: "INT", full: "Interceptions per game", digits: 1 },
      {
        key: "CMP_PCT",
        label: "CMP%",
        full: "Completion percentage",
        derive: (p) => {
          const cmp = num(p, "CMP");
          const att = num(p, "ATT");
          return cmp === null || att === null || att === 0
            ? "—"
            : `${((cmp / att) * 100).toFixed(1)}%`;
        },
      },
    ],
  },
  {
    group: "Rushing",
    positions: ["RB"],
    columns: [
      { key: "CAR", label: "CAR", full: "Carries per game", digits: 1 },
      { key: "RUSH_YDS", label: "RUYDS", full: "Rushing yards per game", digits: 1 },
      {
        key: "YPC",
        label: "YPC",
        full: "Yards per carry",
        derive: (p) => {
          const yds = num(p, "RUSH_YDS");
          const car = num(p, "CAR");
          return yds === null || car === null || car === 0
            ? "—"
            : (yds / car).toFixed(1);
        },
      },
      { key: "RUSH_TD", label: "TD", full: "Rushing touchdowns per game", digits: 1 },
      { key: "REC_YDS", label: "RECYDS", full: "Receiving yards per game", digits: 1 },
    ],
  },
  {
    group: "Receiving",
    positions: ["WR", "TE"],
    columns: [
      { key: "REC", label: "REC", full: "Receptions per game", digits: 1 },
      { key: "TGT", label: "TGT", full: "Targets per game", digits: 1 },
      { key: "REC_YDS", label: "YDS", full: "Receiving yards per game", digits: 1 },
      {
        key: "YPR",
        label: "YPR",
        full: "Yards per reception",
        derive: (p) => {
          const yds = num(p, "REC_YDS");
          const rec = num(p, "REC");
          return yds === null || rec === null || rec === 0
            ? "—"
            : (yds / rec).toFixed(1);
        },
      },
      { key: "REC_TD", label: "TD", full: "Receiving touchdowns per game", digits: 1 },
    ],
  },
];

const HOOPS_GROUPS: GroupSpec[] = [
  {
    group: "Scoring",
    positions: [],
    columns: [
      { key: "MIN", label: "MIN", full: "Minutes per game", digits: 1 },
      { key: "PTS", label: "PTS", full: "Points per game", digits: 1 },
      { key: "REB", label: "REB", full: "Rebounds per game", digits: 1 },
      { key: "AST", label: "AST", full: "Assists per game", digits: 1 },
    ],
  },
];

/**
 * Season per-game averages for a team's roster, grouped by position.
 *
 * Averaged from each player's game log — the same records the player pages
 * render — rather than from stored season totals, so the table always agrees
 * with the games it's summarising.
 */
export function getTeamPlayerAverages(teamId: string): PlayerAverageGroup[] {
  const profile = getTeamProfile(teamId);
  if (!profile) return [];

  const roster = getTeamRoster(teamId);
  const specs = isHoops(profile.team.league) ? HOOPS_GROUPS : FOOTBALL_GROUPS;

  return specs
    .map((spec) => {
      const members = spec.positions.length
        ? roster.filter((p) => spec.positions.includes(p.position))
        : roster;

      const rows = members
        .map((player): PlayerAverageRow | null => {
          const perfs = getExpandedPerformances(player.id);
          if (!perfs.length) return null;

          return {
            playerId: player.id,
            name: player.name,
            shortName: player.shortName,
            position: player.position,
            jersey: player.jersey,
            gamesPlayed: perfs.length,
            values: spec.columns.map((col) => {
              if (col.derive) return col.derive(perfs);
              const value = num(perfs, col.key);
              return value === null ? "—" : value.toFixed(col.digits ?? 1);
            }),
          };
        })
        .filter((row): row is PlayerAverageRow => row !== null)
        // Lead with the biggest contributor in each group.
        .sort((a, b) => Number(b.values[1] ?? 0) - Number(a.values[1] ?? 0));

      return {
        group: spec.group,
        columns: spec.columns.map((c) => c.label),
        columnLabels: spec.columns.map((c) => c.full),
        rows,
      } satisfies PlayerAverageGroup;
    })
    .filter((group) => group.rows.length > 0);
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
  const player = getEnrichedPlayer(playerId);
  if (!player) return [];
  const fantasy = getPlayerFantasy(playerId);
  const base: RankedMetric[] = [...player.seasonStats.metrics];
  if (fantasy) {
    // Fantasy points ranked among the same position pool as counting stats.
    const fptsMetrics = rankMetricsAmongPosition(
      player,
      [
        { label: "FPTS/G", value: String(fantasy.avgPoints) },
        { label: "FPTS", value: String(fantasy.totalPoints) },
      ],
      CURRENT_SEASON.id
    );
    base.push(...fptsMetrics);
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
