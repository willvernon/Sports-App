import type {
  BookQuote,
  Game,
  GameProContext,
  H2HMeeting,
  H2HSeries,
  KeyMatchupRow,
  MarketBoard,
  OddsPoint,
  PlayEvent,
} from "@/lib/types";
import { calculateImpliedProbability } from "@/lib/utils";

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

function quarterLabel(period?: number): string {
  if (!period || period <= 0) return "";
  if (period <= 4) return `Q${period}`;
  return period === 5 ? "OT" : `OT${period - 4}`;
}

/**
 * Prefer scoring plays (clean story of the game); fall back to recent drive plays.
 */
export function transformPlayByPlay(summary: unknown): PlayEvent[] {
  const s = (summary ?? {}) as {
    scoringPlays?: Array<{
      id?: string;
      text?: string;
      awayScore?: number;
      homeScore?: number;
      period?: { number?: number };
      clock?: { displayValue?: string };
      team?: { abbreviation?: string };
      scoringPlay?: boolean;
    }>;
    drives?: {
      previous?: Array<{
        plays?: Array<{
          id?: string;
          text?: string;
          awayScore?: number;
          homeScore?: number;
          period?: { number?: number };
          clock?: { displayValue?: string };
          scoringPlay?: boolean;
          team?: { abbreviation?: string };
          teamParticipants?: Array<{ abbreviation?: string }>;
        }>;
      }>;
      current?: {
        plays?: Array<{
          id?: string;
          text?: string;
          awayScore?: number;
          homeScore?: number;
          period?: { number?: number };
          clock?: { displayValue?: string };
          scoringPlay?: boolean;
          team?: { abbreviation?: string };
          teamParticipants?: Array<{ abbreviation?: string }>;
        }>;
      };
    };
  };

  if (s.scoringPlays?.length) {
    return s.scoringPlays.map((p, i) => ({
      id: p.id ?? `score-${i}`,
      quarter: quarterLabel(p.period?.number),
      clock: p.clock?.displayValue,
      teamAbbr: p.team?.abbreviation ?? "",
      summary: p.text ?? "Score",
      isScore: true,
      homeScore: p.homeScore,
      awayScore: p.awayScore,
    }));
  }

  const events: PlayEvent[] = [];
  const drives = [
    ...(s.drives?.previous ?? []),
    ...(s.drives?.current ? [s.drives.current] : []),
  ];
  for (const drive of drives) {
    for (const p of drive.plays ?? []) {
      if (!p.text) continue;
      // Keep scoring + a sample of non-scoring to avoid dumping hundreds of snaps.
      if (!p.scoringPlay && events.length > 40) continue;
      events.push({
        id: p.id ?? `play-${events.length}`,
        quarter: quarterLabel(p.period?.number),
        clock: p.clock?.displayValue,
        teamAbbr:
          p.team?.abbreviation ??
          p.teamParticipants?.[0]?.abbreviation ??
          "",
        summary: p.text,
        isScore: Boolean(p.scoringPlay),
        homeScore: p.homeScore,
        awayScore: p.awayScore,
      });
    }
  }
  // Show newest last (story order) for scoring; drives are chronological.
  return events.slice(-60);
}

export function transformMarketBoard(
  game: Game,
  summary: unknown
): MarketBoard {
  const s = (summary ?? {}) as {
    pickcenter?: Array<{
      provider?: { name?: string };
      spread?: number;
      overUnder?: number;
      overOdds?: number;
      underOdds?: number;
      moneyline?: {
        home?: { close?: { odds?: string }; open?: { odds?: string } };
        away?: { close?: { odds?: string }; open?: { odds?: string } };
      };
      pointSpread?: {
        home?: {
          close?: { line?: string; odds?: string };
          open?: { line?: string; odds?: string };
        };
      };
      total?: {
        over?: {
          close?: { line?: string; odds?: string };
          open?: { line?: string; odds?: string };
        };
      };
    }>;
    odds?: Array<{
      provider?: { name?: string };
      details?: string;
      spread?: number;
      overUnder?: number;
      moneyline?: {
        home?: { close?: { odds?: string } };
        away?: { close?: { odds?: string } };
      };
    }>;
    predictor?: {
      homeTeam?: { gameProjection?: string };
      awayTeam?: { gameProjection?: string };
    };
  };

  const pick = s.pickcenter?.[0];
  const homeMl =
    parseAmericanOdds(pick?.moneyline?.home?.close?.odds) ?? game.odds_home_ml;
  const awayMl =
    parseAmericanOdds(pick?.moneyline?.away?.close?.odds) ?? game.odds_away_ml;
  const openHomeMl = parseAmericanOdds(pick?.moneyline?.home?.open?.odds);
  const openAwayMl = parseAmericanOdds(pick?.moneyline?.away?.open?.odds);
  const spread =
    parseLine(pick?.pointSpread?.home?.close?.line) ??
    (typeof pick?.spread === "number" ? pick.spread : undefined) ??
    game.odds_spread;
  const openSpread = parseLine(pick?.pointSpread?.home?.open?.line);
  const total =
    parseLine(pick?.total?.over?.close?.line) ??
    (typeof pick?.overUnder === "number" ? pick.overUnder : undefined) ??
    game.odds_total;
  const openTotal = parseLine(pick?.total?.over?.open?.line);

  const now = new Date().toISOString();
  const movement: OddsPoint[] = [];
  if (
    openSpread !== undefined ||
    openTotal !== undefined ||
    openHomeMl !== undefined
  ) {
    movement.push({
      at: now,
      label: "Open",
      spread: openSpread ?? spread,
      total: openTotal ?? total,
      homeMl: openHomeMl ?? homeMl,
      awayMl: openAwayMl ?? awayMl,
    });
  }
  movement.push({
    at: now,
    label: "Now",
    spread,
    total,
    homeMl,
    awayMl,
  });

  const books: BookQuote[] = [];
  const sources = [
    ...(s.pickcenter ?? []).map((p) => ({
      book: p.provider?.name ?? "Consensus",
      homeMl: parseAmericanOdds(p.moneyline?.home?.close?.odds),
      awayMl: parseAmericanOdds(p.moneyline?.away?.close?.odds),
      spread:
        parseLine(p.pointSpread?.home?.close?.line) ??
        (typeof p.spread === "number" ? p.spread : undefined),
      spreadOdds: parseAmericanOdds(p.pointSpread?.home?.close?.odds),
      total:
        parseLine(p.total?.over?.close?.line) ??
        (typeof p.overUnder === "number" ? p.overUnder : undefined),
      overOdds:
        parseAmericanOdds(p.total?.over?.close?.odds) ??
        (typeof p.overOdds === "number" ? p.overOdds : undefined),
      underOdds: typeof p.underOdds === "number" ? p.underOdds : undefined,
    })),
  ];

  // Dedupe by book name; keep first.
  const seen = new Set<string>();
  for (const b of sources) {
    if (seen.has(b.book)) continue;
    seen.add(b.book);
    books.push(b);
  }
  if (!books.length && (homeMl !== undefined || spread !== undefined)) {
    books.push({
      book: "ESPN",
      homeMl,
      awayMl,
      spread,
      total,
    });
  }

  // Implied win % as honest public stand-in (same as card consensus).
  let homeBetPct = 50;
  if (typeof homeMl === "number" && typeof awayMl === "number") {
    const h = calculateImpliedProbability(homeMl);
    const a = calculateImpliedProbability(awayMl);
    const t = h + a;
    if (t > 0) homeBetPct = Math.round((h / t) * 100);
  }

  let modelSpread: number | undefined;
  let modelTotal: number | undefined;
  const homeProj = Number(s.predictor?.homeTeam?.gameProjection);
  const awayProj = Number(s.predictor?.awayTeam?.gameProjection);
  if (Number.isFinite(homeProj) && Number.isFinite(awayProj)) {
    // Spread from home perspective: negative if home projected to win.
    modelSpread = Number((awayProj - homeProj).toFixed(1));
    modelTotal = Number((homeProj + awayProj).toFixed(1));
  }

  return {
    gameId: game.id,
    movement,
    books,
    modelTotal,
    modelSpread,
    public: {
      homeBetPct,
      homeMoneyPct: homeBetPct,
      source: "implied",
    },
    sampleNote: books.length
      ? "Lines from ESPN pick center · implied win % is vig-removed moneyline"
      : "Limited market data for this event",
    updatedAt: now,
  };
}

export function transformH2H(
  game: Game,
  summary: unknown
): H2HSeries {
  const s = (summary ?? {}) as {
    lastFiveGames?: Array<{
      team?: { abbreviation?: string };
      events?: Array<{
        gameDate?: string;
        score?: string;
        opponent?: { abbreviation?: string };
        atVs?: string;
        gameResult?: string;
      }>;
    }>;
  };

  const home = game.home_team?.abbreviation ?? "HOME";
  const away = game.away_team?.abbreviation ?? "AWAY";
  const meetings: H2HMeeting[] = [];

  // lastFiveGames is per-team recent form, not pure H2H — surface as recent context.
  for (const block of s.lastFiveGames ?? []) {
    const teamAbbr = block.team?.abbreviation;
    for (const ev of (block.events ?? []).slice(0, 3)) {
      if (!ev.gameDate) continue;
      meetings.push({
        date: ev.gameDate,
        homeAbbr: ev.atVs === "@" ? ev.opponent?.abbreviation ?? "OPP" : teamAbbr ?? home,
        awayAbbr: ev.atVs === "@" ? teamAbbr ?? away : ev.opponent?.abbreviation ?? "OPP",
        homeScore: 0,
        awayScore: 0,
        homeCovered: ev.gameResult === "W",
      });
    }
  }

  return {
    homeAbbr: home,
    awayAbbr: away,
    meetings: meetings.slice(0, 6),
    homeWins: meetings.filter((m) => m.homeCovered).length,
    awayWins: meetings.filter((m) => m.homeCovered === false).length,
    sampleNote: meetings.length
      ? "Recent team results from ESPN (not pure series H2H)"
      : "No recent series data on this event",
  };
}

export function transformKeyMatchups(
  game: Game,
  summary: unknown
): KeyMatchupRow[] {
  const s = (summary ?? {}) as {
    predictor?: {
      homeTeam?: { gameProjection?: string; teamChanceLoss?: string };
      awayTeam?: { gameProjection?: string; teamChanceLoss?: string };
    };
    boxscore?: {
      teams?: Array<{
        homeAway?: string;
        team?: { abbreviation?: string };
        statistics?: Array<{
          name?: string;
          displayValue?: string;
          label?: string;
        }>;
      }>;
    };
  };

  const home = game.home_team?.abbreviation ?? "HOME";
  const away = game.away_team?.abbreviation ?? "AWAY";
  const rows: KeyMatchupRow[] = [];

  const hp = s.predictor?.homeTeam?.gameProjection;
  const ap = s.predictor?.awayTeam?.gameProjection;
  if (hp && ap) {
    rows.push({
      label: "Matchup predictor",
      leftName: `${away} win%`,
      leftValue: `${(100 - Number(hp)).toFixed(1)}%`,
      rightName: `${home} win%`,
      rightValue: `${Number(hp).toFixed(1)}%`,
      edge:
        Number(hp) > 55 ? "right" : Number(hp) < 45 ? "left" : "even",
    });
  }

  // Surface a couple of boxscore team stats when available (live/final).
  const homeBox = s.boxscore?.teams?.find((t) => t.homeAway === "home");
  const awayBox = s.boxscore?.teams?.find((t) => t.homeAway === "away");
  const pick = (stats: typeof homeBox extends undefined ? never : NonNullable<typeof homeBox>["statistics"], names: string[]) =>
    stats?.find((x) => names.includes(x.name ?? ""));

  if (homeBox?.statistics?.length && awayBox?.statistics?.length) {
    for (const [label, names] of [
      ["Total yards", ["totalYards"]],
      ["Turnovers", ["turnovers"]],
      ["Possession", ["possessionTime", "possession"]],
    ] as const) {
      const l = pick(awayBox.statistics, [...names]);
      const r = pick(homeBox.statistics, [...names]);
      if (!l && !r) continue;
      rows.push({
        label,
        leftName: away,
        leftValue: l?.displayValue ?? "—",
        rightName: home,
        rightValue: r?.displayValue ?? "—",
        edge: "even",
      });
    }
  }

  return rows;
}

export function transformGamePro(
  game: Game,
  summary: unknown
): GameProContext {
  return {
    gameId: game.id,
    markets: transformMarketBoard(game, summary),
    playByPlay: transformPlayByPlay(summary),
    h2h: transformH2H(game, summary),
    keyMatchups: transformKeyMatchups(game, summary),
    sampleNote: "ESPN summary · markets + scoring plays when available",
    gameStatus: game.status,
  };
}
