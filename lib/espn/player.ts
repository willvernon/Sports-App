import type {
  DepthChartGroup,
  DepthChartSlot,
  InjuryStatus,
  League,
  PlayerInjury,
  PlayerPerformance,
  PlayerProfile,
  PlayerProBundle,
  PlayerSeasonStats,
  RankedMetric,
  TeamInjuryReport,
  TeamProBundle,
} from "@/lib/types";
// PlayerUsage is inlined via emptyPlayerPro return type
import { gameId, teamId } from "./ids";

const LEAGUE_FROM_ESPN: Record<string, League> = {
  nfl: "NFL",
  nba: "NBA",
  "college-football": "CFB",
  "mens-college-basketball": "CBB",
  ncaaf: "CFB",
  ncaam: "CBB",
};

export function leagueFromEspnSlug(
  sport?: string,
  league?: string
): League | null {
  const key = (league || sport || "").toLowerCase();
  if (key === "football" && !league) return null;
  if (LEAGUE_FROM_ESPN[key]) return LEAGUE_FROM_ESPN[key];
  // search items use league: "nfl"
  if (key === "nfl") return "NFL";
  if (key === "nba") return "NBA";
  return null;
}

export function leaguePathForCommonApi(league: League): string {
  switch (league) {
    case "NFL":
      return "football/nfl";
    case "NBA":
      return "basketball/nba";
    case "CFB":
      return "football/college-football";
    case "CBB":
      return "basketball/mens-college-basketball";
    default: {
      const _e: never = league;
      return _e;
    }
  }
}

export function playerId(league: League, espnAthleteId: string): string {
  return `${league}-${espnAthleteId}`;
}

export function parsePlayerId(
  id: string
): { league: League; espnId: string } | null {
  const dash = id.indexOf("-");
  if (dash <= 0) return null;
  const prefix = id.slice(0, dash);
  const espnId = id.slice(dash + 1);
  if (!espnId || !["NFL", "NBA", "CFB", "CBB"].includes(prefix)) return null;
  return { league: prefix as League, espnId };
}

function headshotHref(
  headshot?: { href?: string } | string
): string | undefined {
  if (!headshot) return undefined;
  if (typeof headshot === "string") return headshot;
  return headshot.href;
}

/** Build a short primary line from labeled stat arrays. */
function primaryLineFromStats(
  names: string[],
  labels: string[],
  stats: string[],
  position: string
): string {
  const map = new Map<string, string>();
  names.forEach((n, i) => {
    if (stats[i] != null && stats[i] !== "") map.set(n, stats[i]);
  });

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = map.get(k);
      if (v != null) return v;
    }
    return undefined;
  };

  const pos = position.toUpperCase();
  if (pos === "QB") {
    const c = pick("completions");
    const a = pick("passingAttempts");
    const y = pick("passingYards");
    const td = pick("passingTouchdowns");
    const int = pick("interceptions");
    const parts = [
      c && a ? `${c}/${a}` : null,
      y ? `${y} YDS` : null,
      td ? `${td} TD` : null,
      int ? `${int} INT` : null,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  if (["RB", "FB"].includes(pos)) {
    const car = pick("rushingAttempts", "carries");
    const y = pick("rushingYards");
    const td = pick("rushingTouchdowns");
    const parts = [
      car ? `${car} CAR` : null,
      y ? `${y} YDS` : null,
      td ? `${td} TD` : null,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  if (["WR", "TE"].includes(pos)) {
    const rec = pick("receptions");
    const y = pick("receivingYards");
    const td = pick("receivingTouchdowns");
    const parts = [
      rec ? `${rec} REC` : null,
      y ? `${y} YDS` : null,
      td ? `${td} TD` : null,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  if (["PG", "SG", "SF", "PF", "C", "G", "F"].includes(pos)) {
    const pts = pick("points");
    const reb = pick("rebounds", "totalRebounds");
    const ast = pick("assists");
    const parts = [
      pts ? `${pts} PTS` : null,
      reb ? `${reb} REB` : null,
      ast ? `${ast} AST` : null,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }

  // Generic: first 3 non-empty label:value
  const bits: string[] = [];
  for (let i = 0; i < Math.min(stats.length, labels.length); i++) {
    if (!stats[i] || stats[i] === "0" || stats[i] === "0.0") continue;
    bits.push(`${labels[i]} ${stats[i]}`);
    if (bits.length >= 3) break;
  }
  return bits.join(", ") || "—";
}

export function transformAthleteToProfile(
  league: League,
  payload: {
    athlete?: {
      id?: string;
      displayName?: string;
      fullName?: string;
      shortName?: string;
      jersey?: string;
      headshot?: { href?: string } | string;
      position?: { abbreviation?: string; displayName?: string };
      team?: {
        id?: string;
        abbreviation?: string;
        color?: string;
        alternateColor?: string;
        logos?: Array<{ href?: string; rel?: string[] }>;
        logo?: string;
      };
    };
  },
  seasonMetrics?: RankedMetric[],
  gamesPlayed = 0
): PlayerProfile | null {
  const a = payload.athlete;
  if (!a?.id || !(a.displayName || a.fullName)) return null;

  const team = a.team;
  const logo =
    team?.logo ||
    team?.logos?.find((l) => l.rel?.includes("default"))?.href ||
    team?.logos?.[0]?.href;

  const seasonStats: PlayerSeasonStats = {
    gamesPlayed,
    metrics: seasonMetrics ?? [],
  };

  return {
    id: playerId(league, a.id),
    name: a.displayName || a.fullName || "Player",
    shortName: a.shortName || a.displayName || a.fullName || "Player",
    position: a.position?.abbreviation || a.position?.displayName || "",
    league,
    teamId: team?.id ? teamId(league, team.id) : "",
    teamAbbr: team?.abbreviation || "FA",
    teamLogo: logo,
    teamColor: team?.color,
    teamAlternateColor: team?.alternateColor,
    headshot: headshotHref(a.headshot),
    jersey: a.jersey,
    seasonStats,
  };
}

export function transformSeasonMetrics(overview: {
  statistics?: {
    labels?: string[];
    names?: string[];
    displayNames?: string[];
    splits?: Array<{ stats?: string[]; displayName?: string }>;
  };
}): { metrics: RankedMetric[]; gamesPlayed: number } {
  const s = overview.statistics;
  if (!s?.names?.length || !s.splits?.[0]?.stats) {
    return { metrics: [], gamesPlayed: 0 };
  }
  const stats = s.splits[0].stats;
  const labels = s.labels ?? s.displayNames ?? s.names;
  // Prefer a curated set of headline labels when present.
  const preferred = [
    "passingYards",
    "passingTouchdowns",
    "interceptions",
    "QBRating",
    "rushingYards",
    "rushingTouchdowns",
    "receptions",
    "receivingYards",
    "receivingTouchdowns",
    "points",
    "rebounds",
    "assists",
    "steals",
    "blocks",
  ];
  const metrics: RankedMetric[] = [];
  const used = new Set<number>();
  for (const name of preferred) {
    const i = s.names.indexOf(name);
    if (i < 0 || used.has(i)) continue;
    const val = stats[i];
    if (val == null || val === "") continue;
    used.add(i);
    metrics.push({
      label: labels[i] ?? name,
      value: String(val),
    });
    if (metrics.length >= 6) break;
  }
  if (!metrics.length) {
    for (let i = 0; i < Math.min(stats.length, 6); i++) {
      if (!stats[i]) continue;
      metrics.push({ label: labels[i] ?? s.names[i], value: String(stats[i]) });
    }
  }
  // gamesPlayed not always in split — leave 0 unless we count gamelog.
  return { metrics, gamesPlayed: 0 };
}

export function transformGameLog(
  league: League,
  playerAppId: string,
  position: string,
  payload: {
    labels?: string[];
    names?: string[];
    events?: Record<
      string,
      {
        id?: string;
        atVs?: string;
        gameDate?: string;
        homeTeamScore?: string;
        awayTeamScore?: string;
        gameResult?: string;
        homeTeamId?: string;
        opponent?: { abbreviation?: string; id?: string };
        team?: { id?: string; abbreviation?: string };
      }
    >;
    seasonTypes?: Array<{
      categories?: Array<{
        events?: Array<{ eventId?: string; stats?: string[] }>;
      }>;
    }>;
  }
): PlayerPerformance[] {
  const names = payload.names ?? [];
  const labels = payload.labels ?? names;
  const eventMeta = payload.events ?? {};
  const out: PlayerPerformance[] = [];

  for (const season of payload.seasonTypes ?? []) {
    for (const cat of season.categories ?? []) {
      for (const row of cat.events ?? []) {
        const eid = row.eventId;
        if (!eid || !row.stats) continue;
        const meta = eventMeta[eid];
        if (!meta) continue;

        const teamEspnId = meta.team?.id;
        const isHome =
          meta.atVs === "vs" ||
          (teamEspnId != null && meta.homeTeamId === teamEspnId);
        const teamScore = isHome
          ? parseInt(meta.homeTeamScore ?? "0", 10)
          : parseInt(meta.awayTeamScore ?? "0", 10);
        const oppScore = isHome
          ? parseInt(meta.awayTeamScore ?? "0", 10)
          : parseInt(meta.homeTeamScore ?? "0", 10);
        const won = meta.gameResult === "W";

        const stats: Record<string, string | number> = {};
        names.forEach((n, i) => {
          if (row.stats![i] != null) stats[n] = row.stats![i];
        });

        out.push({
          id: `${playerAppId}-${eid}`,
          playerId: playerAppId,
          gameId: gameId(league, eid),
          date: meta.gameDate ?? new Date().toISOString(),
          opponentAbbr: meta.opponent?.abbreviation ?? "OPP",
          homeAway: isHome ? "home" : "away",
          teamScore: Number.isFinite(teamScore) ? teamScore : 0,
          oppScore: Number.isFinite(oppScore) ? oppScore : 0,
          won,
          primaryLine: primaryLineFromStats(names, labels, row.stats, position),
          stats,
          tags: meta.gameResult ? [meta.gameResult] : [],
        });
      }
    }
  }

  // Newest first
  out.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  return out;
}

export function transformSearchItems(items: Array<{
  id?: string;
  displayName?: string;
  shortName?: string;
  type?: string;
  sport?: string;
  league?: string;
  defaultLeagueSlug?: string;
  logos?: Array<{ href?: string }>;
}>): { players: PlayerProfile[]; teams: import("@/lib/types").Team[] } {
  const players: PlayerProfile[] = [];
  const teams: import("@/lib/types").Team[] = [];
  const stamp = new Date().toISOString();

  for (const it of items) {
    if (!it.id || !it.displayName) continue;
    const league = leagueFromEspnSlug(it.sport, it.league || it.defaultLeagueSlug);
    if (!league) continue;

    if (it.type === "player") {
      players.push({
        id: playerId(league, it.id),
        name: it.displayName,
        shortName: it.shortName || it.displayName,
        position: "",
        league,
        teamId: "",
        teamAbbr: "",
        headshot: it.logos?.[0]?.href,
        seasonStats: { gamesPlayed: 0, metrics: [] },
      });
    } else if (it.type === "team") {
      teams.push({
        id: teamId(league, it.id),
        espn_id: it.id,
        league,
        name: it.displayName,
        abbreviation: it.shortName || it.displayName.slice(0, 3).toUpperCase(),
        display_name: it.displayName,
        logo_url: it.logos?.[0]?.href,
        created_at: stamp,
        updated_at: stamp,
      });
    }
  }
  return { players, teams };
}

function mapInjuryStatus(raw?: string): InjuryStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("out") || s.includes("reserve") || s.includes("pup"))
    return "out";
  if (s.includes("doubt")) return "doubtful";
  if (s.includes("question")) return "questionable";
  if (s.includes("probable") || s.includes("day-to-day") || s.includes("dtd"))
    return "probable";
  return "healthy";
}

export function transformDepthAndInjuries(
  league: League,
  teamAppId: string,
  rosterPayload: {
    athletes?: Array<{
      position?: string;
      items?: Array<{
        id?: string;
        displayName?: string;
        shortName?: string;
        jersey?: string;
        position?: { abbreviation?: string };
        injuries?: Array<{ status?: string; date?: string; detail?: string; type?: string }>;
      }>;
    }>;
  },
  depthPayload?: {
    depthchart?: Array<{
      name?: string;
      positions?: Record<
        string,
        {
          position?: { abbreviation?: string; displayName?: string };
          athletes?: Array<{
            id?: string;
            displayName?: string;
            shortName?: string;
            jersey?: string;
          }>;
        }
      >;
    }>;
  }
): TeamProBundle {
  const injuryEntries: TeamInjuryReport["entries"] = [];
  for (const group of rosterPayload.athletes ?? []) {
    for (const a of group.items ?? []) {
      if (!a.id || !a.injuries?.length) continue;
      const inj = a.injuries[0];
      const status = mapInjuryStatus(inj.status);
      if (status === "healthy") continue;
      injuryEntries.push({
        playerId: playerId(league, a.id),
        name: a.displayName ?? "Player",
        position:
          a.position?.abbreviation || group.position || "",
        injury: {
          status,
          detail: inj.detail || inj.status,
          updatedAt: inj.date ?? new Date().toISOString(),
        } satisfies PlayerInjury,
      });
    }
  }

  const depthChart: DepthChartGroup[] = [];
  const charts = depthPayload?.depthchart ?? [];
  // Prefer first chart (base offense/defense package).
  const chart = charts[0];
  if (chart?.positions) {
    for (const slot of Object.values(chart.positions)) {
      const pos =
        slot.position?.abbreviation || slot.position?.displayName || "POS";
      const slots: DepthChartSlot[] = (slot.athletes ?? []).map((ath, i) => ({
        playerId: ath.id ? playerId(league, ath.id) : `${pos}-${i}`,
        name: ath.displayName ?? "Player",
        shortName: ath.shortName ?? ath.displayName ?? "Player",
        jersey: ath.jersey,
        depth: i + 1,
      }));
      if (slots.length) depthChart.push({ position: pos, slots });
    }
  }

  return {
    teamId: teamAppId,
    depthChart,
    injuries: {
      teamId: teamAppId,
      entries: injuryEntries,
      updatedAt: new Date().toISOString(),
    },
    advanced: [],
    provenance: {
      source: "ESPN roster + depth chart",
      updatedAt: new Date().toISOString(),
      sampleNote: "Depth order from ESPN · injuries from roster feed",
    },
  };
}

/** Minimal pro bundle so player page edge tab doesn't hard-fail. */
export function emptyPlayerPro(
  playerId: string,
  advanced: RankedMetric[] = []
): PlayerProBundle {
  const now = new Date().toISOString();
  return {
    playerId,
    injury: { status: "healthy", updatedAt: now },
    usage: {
      gamesSampled: 0,
    },
    matchup: null,
    trends: {
      playerId,
      l5VsSeason: { label: "—", l5: "—", season: "—", delta: "—" },
      flags: [],
      sampleNote: "Trend flags require advanced feed",
    },
    situationSplits: {
      playerId,
      rows: [],
      sampleNote: "Situation splits require advanced feed",
      updatedAt: now,
    },
    advanced,
    provenance: {
      source: "ESPN player card",
      updatedAt: now,
      sampleNote: "Core stats from ESPN · advanced edge metrics not free",
    },
  };
}
