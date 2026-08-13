/**
 * Pro-layer mock generators — matchup, usage, injury, markets, PBP, journal.
 * Deterministic (hash-seeded) so UI never reshuffles between renders.
 */

import { MOCK_TEAMS, getMockGames } from "@/lib/data/mock/fixtures";
import {
  getEnrichedPlayer,
  getExpandedPerformances,
  getPlayerFantasy,
  getTeamRoster,
  resolvePlayer,
} from "@/lib/data/mock/dashboards";
import type {
  BetJournalStats,
  BookQuote,
  DepthChartGroup,
  Game,
  GameProContext,
  H2HSeries,
  InjuryStatus,
  KeyMatchupRow,
  LiveTicketState,
  MarketBoard,
  NextMatchup,
  OddsPoint,
  PlayEvent,
  PlayerInjury,
  PlayerProBundle,
  PlayerSituationSplits,
  PlayerTrends,
  PlayerUsage,
  RankedMetric,
  TeamProBundle,
  UserBet,
} from "@/lib/types";

// Shared slate — same instance as provider/dashboards via getMockGames().
const GAMES = getMockGames();

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function seeded(seed: number, min: number, max: number): number {
  const x = Math.sin(seed) * 10000;
  const frac = x - Math.floor(x);
  return min + frac * (max - min);
}

function nowIso(): string {
  return new Date().toISOString();
}

function hoursAgo(n: number): string {
  const d = new Date();
  d.setHours(d.getHours() - n);
  return d.toISOString();
}

/* -------------------------------------------------------------------------- */
/* Injury                                                                     */
/* -------------------------------------------------------------------------- */

const INJURY_STATUSES: InjuryStatus[] = [
  "healthy",
  "healthy",
  "healthy",
  "healthy",
  "probable",
  "questionable",
  "doubtful",
  "out",
];

export function getPlayerInjury(playerId: string): PlayerInjury {
  const seed = hash(`inj-${playerId}`);
  const status = INJURY_STATUSES[seed % INJURY_STATUSES.length];
  if (status === "healthy") {
    return { status: "healthy", updatedAt: nowIso() };
  }
  const details: Record<string, string> = {
    probable: "Ankle — expected to play",
    questionable: "Hamstring — game-time decision",
    doubtful: "Shoulder — unlikely",
    out: "Knee — ruled out",
    IR: "Season-ending knee",
  };
  const practice =
    status === "questionable"
      ? "Limited Wed · Full Thu pending"
      : status === "probable"
        ? "Full practice"
        : status === "out"
          ? "DNP all week"
          : undefined;
  return {
    status,
    detail: details[status] ?? status,
    practiceNote: practice,
    updatedAt: hoursAgo(seed % 12),
  };
}

/* -------------------------------------------------------------------------- */
/* Usage                                                                      */
/* -------------------------------------------------------------------------- */

export function getPlayerUsage(playerId: string): PlayerUsage {
  const player = resolvePlayer(playerId);
  const seed = hash(`use-${playerId}`);
  const pos = player?.position ?? "WR";
  const isHoops =
    player?.league === "NBA" ||
    player?.league === "CBB" ||
    ["PG", "SG", "SF", "PF", "C", "G", "F"].includes(pos);

  if (isHoops) {
    const usageRate = Number(seeded(seed, 18, 34).toFixed(1));
    return {
      gamesSampled: 12 + (seed % 8),
      usageRate,
      usageRank: 1 + (seed % 40),
      usagePool: 80,
    };
  }

  if (pos === "QB") {
    return {
      gamesSampled: 12 + (seed % 5),
      snapPct: Number(seeded(seed, 92, 100).toFixed(1)),
      timeOfPossShare: Number(seeded(seed + 1, 48, 58).toFixed(1)),
      redZoneTargets: Math.round(seeded(seed + 2, 4, 14)),
      usageRank: 1 + (seed % 20),
      usagePool: 32,
    };
  }

  if (pos === "RB") {
    return {
      gamesSampled: 11 + (seed % 5),
      snapPct: Number(seeded(seed, 45, 78).toFixed(1)),
      carryShare: Number(seeded(seed + 1, 40, 72).toFixed(1)),
      targetShare: Number(seeded(seed + 2, 8, 22).toFixed(1)),
      routePct: Number(seeded(seed + 3, 30, 55).toFixed(1)),
      redZoneCarries: Math.round(seeded(seed + 4, 4, 16)),
      usageRank: 1 + (seed % 48),
      usagePool: 64,
    };
  }

  // WR / TE
  return {
    gamesSampled: 12 + (seed % 5),
    snapPct: Number(seeded(seed, 55, 95).toFixed(1)),
    routePct: Number(seeded(seed + 1, 60, 98).toFixed(1)),
    targetShare: Number(seeded(seed + 2, 12, 32).toFixed(1)),
    redZoneTargets: Math.round(seeded(seed + 3, 3, 14)),
    usageRank: 1 + (seed % 64),
    usagePool: 96,
  };
}

/* -------------------------------------------------------------------------- */
/* Next matchup                                                               */
/* -------------------------------------------------------------------------- */

function gamesForTeam(teamId: string): Game[] {
  return GAMES.filter(
    (g) => g.home_team_id === teamId || g.away_team_id === teamId
  );
}

/** Prefer live → soonest scheduled → most recent final. */
function resolveMatchupGame(teamId: string): { game: Game; context: "next" | "last" } | null {
  const teamGames = gamesForTeam(teamId);
  if (!teamGames.length) return null;

  const live = teamGames.find((g) => g.status === "live");
  if (live) return { game: live, context: "next" };

  const upcoming = teamGames
    .filter((g) => g.status === "scheduled")
    .sort(
      (a, b) =>
        new Date(a.scheduled_date).getTime() -
        new Date(b.scheduled_date).getTime()
    );
  if (upcoming[0]) return { game: upcoming[0], context: "next" };

  const recent = teamGames
    .filter((g) => g.status === "final")
    .sort(
      (a, b) =>
        new Date(b.scheduled_date).getTime() -
        new Date(a.scheduled_date).getTime()
    );
  if (recent[0]) return { game: recent[0], context: "last" };
  return null;
}

export function getPlayerMatchup(playerId: string): NextMatchup | null {
  const player = resolvePlayer(playerId);
  if (!player) return null;

  const resolved = resolveMatchupGame(player.teamId);
  if (!resolved) return null;

  const { game, context } = resolved;
  const seed = hash(`mu-${playerId}`);
  const pos = player.position;

  let defenseLabel = "Defense rank";
  if (["QB"].includes(pos)) defenseLabel = "Pass D vs QB";
  else if (["RB"].includes(pos)) defenseLabel = "Run D vs RB";
  else if (["WR", "TE"].includes(pos)) defenseLabel = "Pass D vs WR/TE";
  else if (["PG", "SG", "SF", "PF", "C", "G", "F"].includes(pos))
    defenseLabel = "DRtg vs position";

  const defenseRank = 1 + (seed % 28);
  const defensePool =
    player.league === "NBA" || player.league === "CBB" ? 30 : 32;

  const isHome = game.home_team_id === player.teamId;
  const opp = isHome ? game.away_team : game.home_team;
  const spread = game.odds_spread;
  let impliedTeamTotal: number | undefined;
  if (typeof game.odds_total === "number" && typeof spread === "number") {
    const homeImplied = game.odds_total / 2 - spread / 2;
    impliedTeamTotal = Number(
      (isHome ? homeImplied : game.odds_total - homeImplied).toFixed(1)
    );
  }

  return {
    gameId: game.id,
    opponentAbbr: opp?.abbreviation ?? "OPP",
    opponentLogo: opp?.logo_url,
    homeAway: isHome ? "home" : "away",
    scheduledDate: game.scheduled_date,
    status: game.status,
    context,
    defenseLabel,
    defenseRank,
    defensePool,
    defenseMetric:
      player.league === "NBA" || player.league === "CBB"
        ? "Opp PPG"
        : pos === "RB"
          ? "Rush yds allowed/g"
          : "Pass yds allowed/g",
    defenseMetricValue: (
      (player.league === "NBA" || player.league === "CBB" ? 105 : 200) +
      (seed % 50)
    ).toFixed(1),
    paceRank: 1 + (seed % defensePool),
    impliedTeamTotal: context === "next" ? impliedTeamTotal : undefined,
    gameTotal: game.odds_total,
    spread:
      context === "next"
        ? isHome
          ? spread
          : spread !== undefined
            ? -spread
            : undefined
        : undefined,
    weather: game.weather,
    sampleNote:
      context === "next"
        ? `Defense rank among ${defensePool} · min 4 games`
        : `Last game context · defense ranks among ${defensePool}`,
  };
}

/* -------------------------------------------------------------------------- */
/* Trends                                                                     */
/* -------------------------------------------------------------------------- */

export function getPlayerTrends(playerId: string): PlayerTrends {
  const player = getEnrichedPlayer(playerId);
  const fantasy = getPlayerFantasy(playerId);
  const seed = hash(`tr-${playerId}`);
  const primary = player?.seasonStats.metrics[0];
  const gp = Math.max(1, player?.seasonStats.gamesPlayed ?? 12);
  const seasonRaw = primary
    ? parseFloat(primary.value.replace(/,/g, "")) || 0
    : 20;

  // Volume counting stats (yards, receptions totals) → per-game for L5 compare.
  const isVolume =
    !!primary &&
    seasonRaw >= 40 &&
    /yds|yards|rec|pass|rush/i.test(primary.label) &&
    !/%|rating|ypc|y\/r|epa/i.test(primary.label);
  const seasonRate = isVolume ? seasonRaw / gp : seasonRaw;
  const factor = 0.88 + (seed % 24) / 100; // 0.88–1.11
  const l5Rate = seasonRate * factor;
  const delta = l5Rate - seasonRate;
  const flags: PlayerTrends["flags"] = [];

  if (delta > seasonRate * 0.1) {
    flags.push({
      kind: "hot",
      label: "Running hot",
      detail: `L5 ${primary?.label ?? "rate"} above season pace`,
    });
  } else if (delta < -seasonRate * 0.08) {
    flags.push({
      kind: "cold",
      label: "Cold stretch",
      detail: `L5 below season ${primary?.label ?? "average"}`,
    });
  }

  if (fantasy && fantasy.avgPoints > 0) {
    const expected = fantasy.avgPoints * (0.9 + (seed % 20) / 100);
    if (fantasy.avgPoints > expected * 1.15) {
      flags.push({
        kind: "regression",
        label: "TD / scoring regression risk",
        detail: "Scoring rate outruns expected from usage & yards",
      });
    }
  }

  if (flags.length === 0) {
    flags.push({
      kind: "breakout",
      label: "Stable baseline",
      detail: "L5 tracks season — no strong regression flag",
    });
  }

  const fmt = (n: number) =>
    Number.isFinite(n)
      ? n >= 100
        ? n.toFixed(0)
        : n.toFixed(1)
      : "—";

  const rateLabel = primary
    ? isVolume
      ? `${primary.label}/G`
      : primary.label
    : "Rate";

  return {
    playerId,
    l5VsSeason: {
      label: rateLabel,
      l5: fmt(l5Rate),
      season: fmt(seasonRate),
      delta: (delta >= 0 ? "+" : "") + fmt(delta),
    },
    expectedFpts: fantasy
      ? Number((fantasy.avgPoints * 0.95).toFixed(1))
      : undefined,
    actualFpts: fantasy?.avgPoints,
    flags,
    sampleNote: "L5 vs season pace · descriptive, not a lock model",
  };
}

export function getPlayerSituationSplits(
  playerId: string
): PlayerSituationSplits {
  const seed = hash(`sit-${playerId}`);
  const perfs = getExpandedPerformances(playerId);
  const n = Math.max(1, perfs.length);

  return {
    playerId,
    rows: [
      {
        label: "vs Top-10 D",
        value: (18 + (seed % 20) + (seed % 10) / 10).toFixed(1) + " FPTS",
        detail: `${2 + (seed % 4)} GP`,
      },
      {
        label: "vs Bottom-10 D",
        value: (22 + (seed % 18) + (seed % 10) / 10).toFixed(1) + " FPTS",
        detail: `${2 + (seed % 5)} GP`,
      },
      {
        label: "As favorite",
        value: (20 + (seed % 15)).toFixed(1) + " FPTS",
        detail: `${Math.ceil(n / 2)} GP`,
      },
      {
        label: "As underdog",
        value: (16 + (seed % 14)).toFixed(1) + " FPTS",
        detail: `${Math.floor(n / 2)} GP`,
      },
      {
        label: "Home",
        value: (19 + (seed % 12)).toFixed(1) + " FPTS",
        detail: `${perfs.filter((p) => p.homeAway === "home").length} GP`,
      },
      {
        label: "Away",
        value: (17 + (seed % 11)).toFixed(1) + " FPTS",
        detail: `${perfs.filter((p) => p.homeAway === "away").length} GP`,
      },
      {
        label: "Indoors / dome",
        value: (21 + (seed % 10)).toFixed(1) + " FPTS",
        detail: `${1 + (seed % 4)} GP`,
      },
      {
        label: "After bye",
        value: (23 + (seed % 8)).toFixed(1) + " FPTS",
        detail: "1 GP",
      },
    ],
    sampleNote: "Situational FPTS averages · small samples marked",
    updatedAt: nowIso(),
  };
}

export function getPlayerAdvanced(playerId: string): RankedMetric[] {
  const player = resolvePlayer(playerId);
  const seed = hash(`adv-${playerId}`);
  const isHoops =
    player?.league === "NBA" ||
    player?.league === "CBB" ||
    ["PG", "SG", "SF", "PF", "C", "G", "F"].includes(player?.position ?? "");

  if (isHoops) {
    return [
      {
        label: "TS%",
        value: (52 + (seed % 12) + (seed % 10) / 10).toFixed(1),
        rank: 1 + (seed % 40),
        percentile: 40 + (seed % 50),
        poolSize: 80,
      },
      {
        label: "USG%",
        value: (18 + (seed % 16) + (seed % 10) / 10).toFixed(1),
        rank: 1 + (seed % 50),
        percentile: 35 + (seed % 55),
        poolSize: 80,
      },
      {
        label: "BPM",
        value: ((seed % 12) - 4 + (seed % 10) / 10).toFixed(1),
        rank: 1 + (seed % 45),
        percentile: 30 + (seed % 60),
        poolSize: 80,
      },
    ];
  }

  const pos = player?.position ?? "WR";
  if (pos === "QB") {
    return [
      {
        label: "EPA/play",
        value: (0.05 + (seed % 25) / 100).toFixed(2),
        rank: 1 + (seed % 28),
        percentile: 25 + (seed % 70),
        poolSize: 32,
      },
      {
        label: "CPOE",
        value: ((seed % 10) - 3 + (seed % 10) / 10).toFixed(1),
        rank: 1 + (seed % 30),
        percentile: 20 + (seed % 70),
        poolSize: 32,
      },
      {
        label: "Pressure %",
        value: (18 + (seed % 20)).toFixed(1),
        rank: 1 + (seed % 32),
        percentile: 30 + (seed % 60),
        poolSize: 32,
        higherIsBetter: false,
      },
    ];
  }

  return [
    {
      label: "YPRR / YPC",
      value: (1.2 + (seed % 20) / 10).toFixed(1),
      rank: 1 + (seed % 50),
      percentile: 25 + (seed % 65),
      poolSize: 64,
    },
    {
      label: "Success %",
      value: (38 + (seed % 25)).toFixed(1),
      rank: 1 + (seed % 48),
      percentile: 30 + (seed % 60),
      poolSize: 64,
    },
    {
      label: "WOPR / Share",
      value: (0.25 + (seed % 40) / 100).toFixed(2),
      rank: 1 + (seed % 55),
      percentile: 20 + (seed % 70),
      poolSize: 64,
    },
  ];
}

export function getPlayerProBundle(playerId: string): PlayerProBundle | null {
  if (!resolvePlayer(playerId)) return null;
  return {
    playerId,
    injury: getPlayerInjury(playerId),
    usage: getPlayerUsage(playerId),
    matchup: getPlayerMatchup(playerId),
    trends: getPlayerTrends(playerId),
    situationSplits: getPlayerSituationSplits(playerId),
    advanced: getPlayerAdvanced(playerId),
    provenance: {
      source: "Mock pro layer (seeded)",
      updatedAt: nowIso(),
      sampleNote:
        "Ranks among position · min GP filters applied in production feeds",
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Team depth + injuries                                                      */
/* -------------------------------------------------------------------------- */

export function getTeamDepthChart(teamId: string): DepthChartGroup[] {
  const roster = getTeamRoster(teamId);
  const byPos = new Map<string, typeof roster>();
  for (const p of roster) {
    const list = byPos.get(p.position) ?? [];
    list.push(p);
    byPos.set(p.position, list);
  }

  const groups: DepthChartGroup[] = [];
  byPos.forEach((players, position) => {
    const slots = players.slice(0, 4).map((p, i) => {
      const inj = getPlayerInjury(p.id).status;
      const base = position === "QB" ? 95 : 70 - i * 22;
      return {
        playerId: p.id,
        name: p.name,
        shortName: p.shortName,
        jersey: p.jersey,
        depth: i + 1,
        projectedSnapPct: Math.max(5, base + (hash(p.id) % 8)),
        injury: inj === "healthy" ? undefined : inj,
        snapIfStarterOut:
          i === 1 ? Math.min(95, base + 35) : i > 1 ? base + 15 : undefined,
      };
    });
    groups.push({ position, slots });
  });

  // Stable order: skill first for football-ish, alpha otherwise
  const order = ["QB", "RB", "WR", "TE", "PG", "SG", "SF", "PF", "C", "G", "F"];
  groups.sort((a, b) => {
    const ia = order.indexOf(a.position);
    const ib = order.indexOf(b.position);
    if (ia === -1 && ib === -1) return a.position.localeCompare(b.position);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return groups;
}

export function getTeamInjuryReport(teamId: string): TeamProBundle["injuries"] {
  const roster = getTeamRoster(teamId);
  const entries = roster
    .map((p) => ({
      playerId: p.id,
      name: p.name,
      position: p.position,
      injury: getPlayerInjury(p.id),
    }))
    .filter((e) => e.injury.status !== "healthy")
    .slice(0, 8);

  return { teamId, entries, updatedAt: nowIso() };
}

export function getTeamAdvanced(teamId: string): RankedMetric[] {
  const seed = hash(`tadv-${teamId}`);
  const team = MOCK_TEAMS.find((t) => t.id === teamId);
  const isHoops = team?.league === "NBA" || team?.league === "CBB";

  if (isHoops) {
    return [
      {
        label: "Off Rtg",
        value: (108 + (seed % 15)).toFixed(1),
        rank: 1 + (seed % 30),
        percentile: 20 + (seed % 70),
        poolSize: 30,
      },
      {
        label: "Def Rtg",
        value: (105 + (seed % 14)).toFixed(1),
        rank: 1 + (seed % 30),
        percentile: 20 + (seed % 70),
        poolSize: 30,
        higherIsBetter: false,
      },
      {
        label: "Net Rtg",
        value: ((seed % 20) - 8).toFixed(1),
        rank: 1 + (seed % 28),
        percentile: 25 + (seed % 65),
        poolSize: 30,
      },
    ];
  }

  return [
    {
      label: "EPA/play",
      value: ((seed % 20) / 100 - 0.05).toFixed(2),
      rank: 1 + (seed % 28),
      percentile: 20 + (seed % 70),
      poolSize: 32,
    },
    {
      label: "Success %",
      value: (40 + (seed % 18)).toFixed(1),
      rank: 1 + (seed % 30),
      percentile: 25 + (seed % 65),
      poolSize: 32,
    },
    {
      label: "DVOA-ish",
      value: ((seed % 30) - 12).toFixed(1) + "%",
      rank: 1 + (seed % 32),
      percentile: 20 + (seed % 70),
      poolSize: 32,
    },
  ];
}

export function getTeamProBundle(teamId: string): TeamProBundle | null {
  if (!MOCK_TEAMS.some((t) => t.id === teamId)) return null;
  return {
    teamId,
    depthChart: getTeamDepthChart(teamId),
    injuries: getTeamInjuryReport(teamId),
    advanced: getTeamAdvanced(teamId),
    provenance: {
      source: "Mock pro layer (seeded)",
      updatedAt: nowIso(),
      sampleNote: "Depth order curated + synthetic · snaps projected",
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Game markets / PBP / H2H                                                   */
/* -------------------------------------------------------------------------- */

export function getMarketBoard(gameId: string): MarketBoard {
  const game = GAMES.find((g) => g.id === gameId);
  const seed = hash(`mkt-${gameId}`);
  const openSpread = game?.odds_spread ?? -3;
  const openTotal = game?.odds_total ?? 45;
  const openHomeMl = game?.odds_home_ml ?? -150;
  const openAwayMl = game?.odds_away_ml ?? 130;

  const move = (seed % 7) - 3;
  const totalMove = (seed % 5) - 2;

  const movement: OddsPoint[] = [
    {
      at: hoursAgo(72),
      label: "Open",
      spread: openSpread,
      total: openTotal,
      homeMl: openHomeMl,
      awayMl: openAwayMl,
    },
    {
      at: hoursAgo(24),
      label: "1d",
      spread: openSpread + move * 0.5,
      total: openTotal + totalMove * 0.5,
      homeMl: openHomeMl + move * 5,
      awayMl: openAwayMl - move * 5,
    },
    {
      at: hoursAgo(1),
      label: "1h",
      spread: openSpread + move * 0.8,
      total: openTotal + totalMove * 0.8,
      homeMl: openHomeMl + move * 8,
      awayMl: openAwayMl - move * 8,
    },
    {
      at: nowIso(),
      label: "Now",
      spread: openSpread + move,
      total: openTotal + totalMove,
      homeMl: openHomeMl + move * 10,
      awayMl: openAwayMl - move * 10,
    },
  ];

  const booksRaw: Omit<
    BookQuote,
    "isBestHomeMl" | "isBestAwayMl" | "isBestSpread" | "isBestTotal"
  >[] = [
    {
      book: "DraftKings",
      homeMl: openHomeMl + move * 10,
      awayMl: openAwayMl - move * 8,
      spread: openSpread + move,
      spreadOdds: -110,
      total: openTotal + totalMove,
      overOdds: -108,
      underOdds: -112,
    },
    {
      book: "FanDuel",
      homeMl: openHomeMl + move * 8,
      awayMl: openAwayMl - move * 10,
      spread: openSpread + move - 0.5,
      spreadOdds: -105,
      total: openTotal + totalMove + 0.5,
      overOdds: -110,
      underOdds: -110,
    },
    {
      book: "BetMGM",
      homeMl: openHomeMl + move * 12,
      awayMl: openAwayMl - move * 6,
      spread: openSpread + move,
      spreadOdds: -115,
      total: openTotal + totalMove,
      overOdds: -105,
      underOdds: -115,
    },
    {
      book: "Kalshi-par",
      homeMl: openHomeMl + move * 9,
      awayMl: openAwayMl - move * 9,
      spread: openSpread + move + 0.5,
      spreadOdds: -110,
      total: openTotal + totalMove - 0.5,
      overOdds: -110,
      underOdds: -110,
    },
  ];

  const bestHome = Math.max(...booksRaw.map((b) => b.homeMl ?? -9999));
  const bestAway = Math.max(...booksRaw.map((b) => b.awayMl ?? -9999));
  // Best spread for home bettor = highest (least negative / most points)
  const bestSpread = Math.max(...booksRaw.map((b) => b.spread ?? -999));
  const bestTotal = Math.min(...booksRaw.map((b) => b.total ?? 999)); // juiciest over number often lower juice elsewhere; mark lowest total as "best" for unders awareness

  const books: BookQuote[] = booksRaw.map((b) => ({
    ...b,
    isBestHomeMl: b.homeMl === bestHome,
    isBestAwayMl: b.awayMl === bestAway,
    isBestSpread: b.spread === bestSpread,
    isBestTotal: b.total === bestTotal,
  }));

  const homeBetPct = 35 + (seed % 40);
  const homeMoneyPct = homeBetPct + ((seed % 20) - 10);
  let sharpLean: MarketBoard["public"]["sharpLean"];
  if (homeMoneyPct - homeBetPct >= 12) sharpLean = "home";
  else if (homeBetPct - homeMoneyPct >= 12) sharpLean = "away";

  const modelTotal = Number(
    (
      openTotal +
      totalMove * 0.3 +
      ((seed % 10) - 5) / 2
    ).toFixed(1)
  );
  const modelSpread = Number((openSpread + move * 0.4).toFixed(1));

  return {
    gameId,
    movement,
    books,
    modelTotal,
    modelSpread,
    public: {
      homeBetPct: Math.max(5, Math.min(95, homeBetPct)),
      homeMoneyPct: Math.max(5, Math.min(95, homeMoneyPct)),
      sharpLean,
      source: "consensus",
    },
    kalshi: [
      {
        title: `${game?.home_team?.abbreviation ?? "HOME"} win`,
        yesCents: Math.round(
          100 / (1 + 100 / Math.max(Math.abs(openHomeMl), 100))
        ),
        volume: 4000 + (seed % 9000),
      },
      {
        title: `Total over ${openTotal}`,
        yesCents: 48 + (seed % 10),
        volume: 2000 + (seed % 5000),
      },
    ],
    sampleNote:
      "Mock books + movement · replace with odds snapshots in production",
    updatedAt: nowIso(),
  };
}

export function getPlayByPlay(gameId: string): PlayEvent[] {
  const game = GAMES.find((g) => g.id === gameId);
  if (!game) return [];
  const seed = hash(`pbp-${gameId}`);
  const home = game.home_team?.abbreviation ?? "HOME";
  const away = game.away_team?.abbreviation ?? "AWAY";

  if (game.status === "scheduled") {
    return [];
  }

  const events: PlayEvent[] = [];
  let hs = 0;
  let as_ = 0;
  const scripts = [
    { q: "Q1", clock: "12:02", team: away, text: "Opening drive field goal", pts: 3, side: "away" as const },
    { q: "Q1", clock: "4:18", team: home, text: "TD pass — 22 yds", pts: 7, side: "home" as const },
    { q: "Q2", clock: "9:44", team: away, text: "TD rush — 3 yds", pts: 7, side: "away" as const },
    { q: "Q2", clock: "0:28", team: home, text: "FG 41 yds", pts: 3, side: "home" as const },
    { q: "Q3", clock: "6:11", team: home, text: "INT returned for TD", pts: 7, side: "home" as const },
    { q: "Q3", clock: "1:02", team: away, text: "TD pass — 14 yds", pts: 7, side: "away" as const },
    { q: "Q4", clock: "8:33", team: home, text: "FG 29 yds", pts: 3, side: "home" as const },
    { q: "Q4", clock: "2:14", team: away, text: "Turnover on downs", pts: 0, side: "away" as const },
  ];

  const take = game.status === "live" ? 3 + (seed % 4) : scripts.length;
  scripts.slice(0, take).forEach((s, i) => {
    if (s.side === "home") hs += s.pts;
    else as_ += s.pts;
    events.push({
      id: `${gameId}-pbp-${i}`,
      quarter: s.q,
      clock: s.clock,
      teamAbbr: s.team === home ? home : away,
      summary: s.text,
      isScore: s.pts > 0,
      homeScore: hs,
      awayScore: as_,
    });
  });

  return events.reverse(); // newest first
}

export function getH2HSeries(gameId: string): H2HSeries {
  const game = GAMES.find((g) => g.id === gameId);
  const home = game?.home_team?.abbreviation ?? "HOME";
  const away = game?.away_team?.abbreviation ?? "AWAY";
  const seed = hash(`h2h-${home}-${away}`);

  const meetings = Array.from({ length: 5 }, (_, i) => {
    const hs = 14 + ((seed + i * 7) % 24);
    const as_ = 10 + ((seed + i * 11) % 28);
    const spreadClose = -3 + ((seed + i) % 8) - 3;
    const totalClose = 42 + ((seed + i * 3) % 12);
    const homeCovered = hs + spreadClose > as_;
    const wentOver = hs + as_ > totalClose;
    const year = 2025 - i;
    return {
      date: `${year}-11-${10 + i}`,
      homeAbbr: i % 2 === 0 ? home : away,
      awayAbbr: i % 2 === 0 ? away : home,
      homeScore: i % 2 === 0 ? hs : as_,
      awayScore: i % 2 === 0 ? as_ : hs,
      spreadClose,
      totalClose,
      homeCovered,
      wentOver,
    };
  });

  const homeWins = meetings.filter((m) => {
    const homeWon =
      (m.homeAbbr === home && m.homeScore > m.awayScore) ||
      (m.awayAbbr === home && m.awayScore > m.homeScore);
    return homeWon;
  }).length;

  const covers = meetings.filter((m) => m.homeCovered).length;
  const overs = meetings.filter((m) => m.wentOver).length;

  return {
    homeAbbr: home,
    awayAbbr: away,
    meetings,
    homeWins,
    awayWins: meetings.length - homeWins,
    homeAts: `${covers}-${meetings.length - covers}`,
    overUnder: `${overs}-${meetings.length - overs}`,
    sampleNote: "Last 5 meetings · ATS from closing lines (mock)",
  };
}

export function getKeyMatchups(gameId: string): KeyMatchupRow[] {
  const game = GAMES.find((g) => g.id === gameId);
  const home = game?.home_team?.abbreviation ?? "HOME";
  const away = game?.away_team?.abbreviation ?? "AWAY";
  const seed = hash(`km-${gameId}`);

  return [
    {
      label: "Pass offense vs pass defense",
      leftName: `${away} pass EPA`,
      leftValue: (0.05 + (seed % 20) / 100).toFixed(2),
      rightName: `${home} pass D`,
      rightValue: `#${1 + (seed % 28)}`,
      edge: seed % 3 === 0 ? "left" : seed % 3 === 1 ? "right" : "even",
    },
    {
      label: "Run game vs front",
      leftName: `${away} YPC`,
      leftValue: (3.8 + (seed % 20) / 10).toFixed(1),
      rightName: `${home} rush D`,
      rightValue: `#${1 + (seed % 30)}`,
      edge: seed % 2 === 0 ? "right" : "left",
    },
    {
      label: "Explosive plays",
      leftName: `${away} 20+`,
      leftValue: String(4 + (seed % 8)),
      rightName: `${home} 20+ allowed`,
      rightValue: String(5 + (seed % 7)),
      edge: "even",
    },
    {
      label: "Red zone TD %",
      leftName: away,
      leftValue: `${50 + (seed % 30)}%`,
      rightName: home,
      rightValue: `${48 + (seed % 28)}%`,
      edge: seed % 2 === 0 ? "left" : "right",
    },
  ];
}

export function getGameProContext(gameId: string): GameProContext | null {
  // Always return a board — live ESPN game ids aren't in the mock slate, but
  // markets/H2H generators already fall back to defaults when the game is missing.
  return {
    gameId,
    markets: getMarketBoard(gameId),
    playByPlay: getPlayByPlay(gameId),
    h2h: getH2HSeries(gameId),
    keyMatchups: getKeyMatchups(gameId),
    sampleNote: "Pro game context · mock feeds (not live odds books)",
    gameStatus: GAMES.find((g) => g.id === gameId)?.status,
  };
}

/* -------------------------------------------------------------------------- */
/* Bet journal + live cover                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Close-line value in half-points (spread/total) or rough “cents/10” (ML).
 * Positive = beat the close. Direction-aware for the side you bet.
 */
function clvForBet(bet: UserBet): number {
  if (bet.bet_type === "spread") {
    const open = bet.open_line ?? bet.line;
    const close = bet.closing_line ?? bet.line;
    if (open === undefined || close === undefined) return 0;
    // Line is for the side bet: moving from -3 to -2.5 is +0.5 CLV for that side.
    return close - open;
  }
  if (bet.bet_type === "total") {
    const open = bet.open_line ?? bet.line;
    const close = bet.closing_line ?? bet.line;
    if (open === undefined || close === undefined) return 0;
    // Over wants a higher number; under wants lower.
    if (bet.bet_side === "under") return open - close;
    if (bet.bet_side === "over") return close - open;
    return 0;
  }
  // ML: better price at open than close (e.g. -130 open, -145 close → +1.5).
  const open = bet.open_odds ?? bet.odds;
  const close = bet.closing_odds ?? bet.odds;
  // American: for favorites, higher (less negative) is better; for dogs, higher positive is better.
  // Difference open - close is positive when you got the better number at open for favorites
  // going from -130 to -145: open - close = 15 → use /10 for display scale.
  return (open - close) / 10;
}

export function getBetJournalStats(bets: UserBet[]): BetJournalStats {
  const active = bets.filter((b) => b.status !== "cancelled");
  const pending = active.filter((b) => b.status === "pending");
  const graded = active.filter((b) =>
    ["won", "lost", "push"].includes(b.status)
  );
  const wins = graded.filter((b) => b.status === "won");
  const losses = graded.filter((b) => b.status === "lost");
  const pushes = graded.filter((b) => b.status === "push");

  const netProfit = graded.reduce((s, b) => {
    if (b.status === "won") {
      return s + (b.result_amount ?? 0);
    }
    if (b.status === "lost") return s - b.amount;
    return s;
  }, 0);

  const totalRisked = graded
    .filter((b) => b.status !== "push")
    .reduce((s, b) => s + b.amount, 0);

  const unitsNet = graded.reduce((s, b) => {
    const u = b.units ?? b.amount / 100;
    if (b.status === "won") {
      const profit = b.result_amount ?? 0;
      return s + (b.amount > 0 ? (profit / b.amount) * u : 0);
    }
    if (b.status === "lost") return s - u;
    return s;
  }, 0);

  const clvs = graded.map(clvForBet);
  const avgClv =
    clvs.length > 0 ? clvs.reduce((a, b) => a + b, 0) / clvs.length : 0;

  const byTypeMap = new Map<string, { bets: number; net: number; risked: number }>();
  const byLeagueMap = new Map<
    string,
    { bets: number; net: number; risked: number }
  >();

  for (const b of graded) {
    const t = byTypeMap.get(b.bet_type) ?? { bets: 0, net: 0, risked: 0 };
    t.bets += 1;
    if (b.status === "won") t.net += b.result_amount ?? 0;
    if (b.status === "lost") t.net -= b.amount;
    if (b.status !== "push") t.risked += b.amount;
    byTypeMap.set(b.bet_type, t);

    const lg = b.game?.league ?? "—";
    const l = byLeagueMap.get(lg) ?? { bets: 0, net: 0, risked: 0 };
    l.bets += 1;
    if (b.status === "won") l.net += b.result_amount ?? 0;
    if (b.status === "lost") l.net -= b.amount;
    if (b.status !== "push") l.risked += b.amount;
    byLeagueMap.set(lg, l);
  }

  const roi = (net: number, risked: number) =>
    risked > 0 ? (net / risked) * 100 : 0;

  return {
    totalBets: active.length,
    pending: pending.length,
    graded: graded.length,
    wins: wins.length,
    losses: losses.length,
    pushes: pushes.length,
    winPct: graded.length ? (wins.length / graded.length) * 100 : 0,
    netProfit,
    totalRisked,
    roiPct: roi(netProfit, totalRisked),
    unitsNet: Number(unitsNet.toFixed(2)),
    avgClv: Number(avgClv.toFixed(2)),
    byType: Array.from(byTypeMap.entries()).map(([betType, v]) => ({
      betType,
      bets: v.bets,
      net: v.net,
      roiPct: roi(v.net, v.risked),
    })),
    byLeague: Array.from(byLeagueMap.entries()).map(([league, v]) => ({
      league,
      bets: v.bets,
      net: v.net,
      roiPct: roi(v.net, v.risked),
    })),
  };
}

/**
 * Mid-game "would this cash if it ended now?" for ML/spread/total.
 *
 * Spread math matches `calculateSpreadResult`: `bet.line` is the line for the
 * side the user bet (home -3 or away +3), not always the home-relative board.
 */
export function getLiveTicketState(bet: UserBet): LiveTicketState | null {
  const game = bet.game;
  if (!game || bet.status !== "pending") return null;
  if (game.status !== "live" && game.status !== "final") {
    return {
      coverIfNow: 0,
      label: "Pre-game",
      detail: "No live margin yet",
    };
  }

  const hs = game.home_score ?? 0;
  const as_ = game.away_score ?? 0;

  if (bet.bet_type === "moneyline") {
    // Prefer team_id; only use bet_side when team is unknown.
    const isHome =
      bet.team_id != null
        ? bet.team_id === game.home_team_id
        : bet.bet_side === "home";
    if (bet.team_id == null && bet.bet_side !== "home" && bet.bet_side !== "away") {
      return {
        coverIfNow: 0,
        label: "Pending",
        detail: "Moneyline side not set",
      };
    }
    const winning = isHome ? hs > as_ : as_ > hs;
    const tied = hs === as_;
    const margin = isHome ? hs - as_ : as_ - hs;
    return {
      coverIfNow: tied ? 0 : winning ? 1 : -1,
      label: tied ? "Tied" : winning ? "Winning" : "Losing",
      detail: `Score ${as_}–${hs}`,
      cashProbability: tied
        ? 50
        : winning
          ? 62 + Math.min(20, Math.abs(margin) * 3)
          : Math.max(5, 35 - Math.min(20, Math.abs(margin) * 2)),
      currentMargin: margin,
    };
  }

  if (bet.bet_type === "spread" && bet.line !== undefined) {
    const isHomeTeam =
      bet.team_id != null
        ? bet.team_id === game.home_team_id
        : bet.bet_side === "home";
    // Same adjustment as calculateSpreadResult in lib/betting/calculations.ts
    const adjustedHome = hs + (isHomeTeam ? bet.line : -bet.line);
    const margin = isHomeTeam
      ? adjustedHome - as_
      : as_ - adjustedHome;
    const push = Math.abs(margin) < 1e-6;
    const cover = margin > 0;
    return {
      coverIfNow: push ? 0 : cover ? 1 : -1,
      label: push ? "Push" : cover ? "Covering" : "Not covering",
      detail: `Margin ${margin > 0 ? "+" : ""}${margin.toFixed(1)} · line ${
        bet.line > 0 ? "+" : ""
      }${bet.line}`,
      cashProbability: push
        ? 50
        : cover
          ? 58 + Math.min(25, margin * 4)
          : Math.max(5, 40 - Math.min(25, Math.abs(margin) * 4)),
      currentMargin: margin,
    };
  }

  if (bet.bet_type === "total" && bet.line !== undefined) {
    const total = hs + as_;
    // Align with calculateTotalResult: only "over" wins when side is over;
    // missing side stays pending rather than silently treating as over.
    if (bet.bet_side !== "over" && bet.bet_side !== "under") {
      return {
        coverIfNow: 0,
        label: "Pending",
        detail: "Total side (over/under) not set",
      };
    }
    const over = bet.bet_side === "over";
    const margin = over ? total - bet.line : bet.line - total;
    const push = Math.abs(margin) < 1e-6;
    const cover = margin > 0;
    return {
      coverIfNow: push ? 0 : cover ? 1 : -1,
      label: push ? "Push" : cover ? "Winning" : "Losing",
      detail: `Total ${total} · ${over ? "O" : "U"}${bet.line}`,
      cashProbability: push
        ? 50
        : cover
          ? 55 + Math.min(20, margin * 3)
          : 42,
      currentMargin: margin,
    };
  }

  return {
    coverIfNow: 0,
    label: "Pending",
    detail: "Prop / complex — manual grade",
  };
}
