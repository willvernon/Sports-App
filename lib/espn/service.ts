import type { DateScope, Game, League, Team } from "@/lib/types";
import { addDays, getLocalDate, localDayKey } from "@/lib/utils/date";
import { espnClient } from "./client";
import { parseGameId } from "./ids";
import {
  transformSummaryToDetail,
  transformSummaryToGame,
} from "./summary";
import {
  transformTeamProfile,
  transformTeamRoster,
  transformTeamSchedule,
} from "./team";
import { transformGamePro } from "./pro";
import {
  emptyPlayerPro,
  parsePlayerId,
  transformAthleteToProfile,
  transformDepthAndInjuries,
  transformGameLog,
  transformSearchItems,
  transformSeasonMetrics,
} from "./player";
import type {
  GameDetailResponse,
  GameProContext,
  PlayerPerformance,
  PlayerProfile,
  PlayerProBundle,
  SearchResult,
  TeamPerformance,
  TeamProBundle,
  TeamProfile,
} from "@/lib/types";
import { memoryGet, memorySet } from "./memory-cache";
import { CACHE_TTL } from "@/lib/constants";
import { parseTeamId } from "./ids";

const ALL_LEAGUES: League[] = ["NFL", "NBA", "CFB", "CBB"];

/** Sports days run on US clocks — default Eastern when no profile TZ is provided. */
const DEFAULT_TZ = "America/New_York";

function leaguesFor(league?: League | "all"): League[] {
  if (!league || league === "all") return ALL_LEAGUES;
  return [league];
}

function startOfLocalDay(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`);
}

/**
 * Dates to request from ESPN for a given scope.
 * - previous: today-8 … today-2 (7 days before yesterday)
 * - yesterday / today: single day
 * - upcoming: day-by-day window (ESPN's undated board truncates at ~99 events;
 *   CFB week 1 alone is 150+ when pulled per-day)
 */
export function datesForScope(
  dateScope: DateScope,
  timezone: string = DEFAULT_TZ,
  league?: League
): string[] {
  const today = getLocalDate(timezone);
  if (dateScope === "today") return [today];
  if (dateScope === "yesterday") return [addDays(today, -1)];
  if (dateScope === "previous") {
    // Seven days ending the day before yesterday (yesterday has its own tab).
    const dates: string[] = [];
    for (let i = 8; i >= 2; i--) {
      dates.push(addDays(today, -i));
    }
    return dates;
  }

  // College football dumps 50–80 games on Saturdays — need a long day window.
  // Pro leagues are sparse; 14 days + default slate is enough.
  const horizon =
    league === "CFB" || league === "CBB" ? 42 : league === "NFL" ? 21 : 14;
  const dates: string[] = [];
  for (let i = 1; i <= horizon; i++) {
    dates.push(addDays(today, i));
  }
  return dates;
}

function filterByScope(
  games: Game[],
  dateScope: DateScope,
  timezone: string
): Game[] {
  const today = getLocalDate(timezone);
  const yesterday = addDays(today, -1);
  const previousStart = addDays(today, -8);
  const previousEnd = addDays(today, -2); // inclusive window with yesterday excluded
  const todayStart = startOfLocalDay(today).getTime();

  return games
    .filter((g) => {
      const day = localDayKey(g.scheduled_date, timezone);
      if (dateScope === "today") return day === today;
      if (dateScope === "yesterday") return day === yesterday;
      if (dateScope === "previous") {
        return day >= previousStart && day <= previousEnd;
      }
      // upcoming: strictly after today in local calendar sense
      return day > today;
    })
    .filter((g) => {
      if (dateScope === "upcoming") {
        return new Date(g.scheduled_date).getTime() >= todayStart;
      }
      return true;
    });
}

function dedupeGames(games: Game[]): Game[] {
  const map = new Map<string, Game>();
  for (const g of games) {
    const prev = map.get(g.id);
    if (!prev) {
      map.set(g.id, g);
      continue;
    }
    // Prefer the richer / more live version.
    const rank = (x: Game) =>
      x.status === "live" ? 3 : x.status === "final" ? 2 : 1;
    if (rank(g) >= rank(prev)) map.set(g.id, g);
  }
  return Array.from(map.values());
}

async function fetchLeagueDates(
  league: League,
  dates: string[]
): Promise<Game[]> {
  const settled = await Promise.allSettled(
    dates.map((date) => espnClient.getGames(league, date))
  );
  const games: Game[] = [];
  for (const result of settled) {
    if (result.status === "fulfilled") {
      games.push(...result.value);
    }
  }
  return games;
}

/**
 * For "upcoming", also pull the default (no date) scoreboard — ESPN often
 * returns the current week slate there even when day-by-day is sparse.
 */
async function fetchDefaultSlate(league: League): Promise<Game[]> {
  try {
    return await espnClient.getGames(league);
  } catch {
    return [];
  }
}

export async function fetchGamesForScope(params: {
  league?: League | "all";
  dateScope: DateScope;
  teamId?: string;
  timezone?: string;
}): Promise<Game[]> {
  const timezone = params.timezone || DEFAULT_TZ;
  const leagues = leaguesFor(params.league);

  // Include horizon in key so CFB 42d vs NFL 21d don't share a truncated cache.
  const cacheKey = `svc:games:v2:${leagues.join(",")}:${params.dateScope}:${timezone}:${params.teamId ?? ""}`;
  const cached = memoryGet<Game[]>(cacheKey);
  if (cached) return cached;

  const leagueFetches = leagues.map(async (league) => {
    const dates = datesForScope(params.dateScope, timezone, league);
    const dated = await fetchLeagueDates(league, dates);

    // Default + week boards still help for sparse pro slates / metadata.
    const extras: Game[] = [];
    if (
      params.dateScope === "upcoming" ||
      params.dateScope === "previous" ||
      params.dateScope === "yesterday" ||
      params.dateScope === "today"
    ) {
      extras.push(...(await fetchDefaultSlate(league)));
    }
    // CFB/NFL week boards catch games the day list might miss mid-week.
    if (params.dateScope === "upcoming" && (league === "CFB" || league === "NFL")) {
      const weekFetches = await Promise.allSettled(
        [1, 2, 3].map((w) => espnClient.getGamesByWeek(league, w, 2))
      );
      for (const r of weekFetches) {
        if (r.status === "fulfilled") extras.push(...r.value);
      }
    }
    return [...dated, ...extras];
  });

  const results = await Promise.all(leagueFetches);
  let games = dedupeGames(results.flat());
  games = filterByScope(games, params.dateScope, timezone);

  if (params.teamId) {
    games = games.filter(
      (g) =>
        g.home_team_id === params.teamId || g.away_team_id === params.teamId
    );
  }

  // Live first, then by tip time — the slate should surface what's on right now.
  const statusRank = (s: Game["status"]) =>
    s === "live" ? 0 : s === "scheduled" ? 1 : s === "final" ? 2 : 3;
  games.sort((a, b) => {
    const sr = statusRank(a.status) - statusRank(b.status);
    if (sr !== 0) return sr;
    return (
      new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
    );
  });

  const ttl = games.some((g) => g.status === "live")
    ? CACHE_TTL.LIVE_GAME
    : params.dateScope === "yesterday"
      ? CACHE_TTL.FINAL_GAME
      : CACHE_TTL.SCHEDULED_GAME_SOON;

  memorySet(cacheKey, games, ttl);
  return games;
}

export async function fetchGameById(id: string): Promise<Game | null> {
  const parsed = parseGameId(id);
  if (!parsed) return null;

  const cacheKey = `svc:game:${id}`;
  const cached = memoryGet<Game>(cacheKey);
  if (cached) return cached;

  // 1) Fast path: recent scoreboards (today / yesterday / default slate).
  const timezone = DEFAULT_TZ;
  const dates = [
    ...datesForScope("yesterday", timezone),
    ...datesForScope("today", timezone),
  ];

  try {
    const dated = await fetchLeagueDates(parsed.league, dates);
    const def = await fetchDefaultSlate(parsed.league);
    const hit = dedupeGames([...dated, ...def]).find((g) => g.id === id);
    if (hit) {
      const ttl =
        hit.status === "live"
          ? CACHE_TTL.LIVE_GAME
          : hit.status === "final"
            ? CACHE_TTL.FINAL_GAME
            : CACHE_TTL.SCHEDULED_GAME_SOON;
      memorySet(cacheKey, hit, ttl);
      return hit;
    }
  } catch {
    // Fall through to summary reconstruction.
  }

  // 2) Summary header works for historical events not on the current slate.
  try {
    const summary = await espnClient.getGameSummary(
      parsed.league,
      parsed.eventId
    );
    const fromSummary = transformSummaryToGame(summary, parsed.league);
    if (fromSummary) {
      const ttl =
        fromSummary.status === "live"
          ? CACHE_TTL.LIVE_GAME
          : fromSummary.status === "final"
            ? CACHE_TTL.FINAL_GAME
            : CACHE_TTL.SCHEDULED_GAME_SOON;
      memorySet(cacheKey, fromSummary, ttl);
      return fromSummary;
    }
  } catch {
    return null;
  }

  return null;
}

export async function fetchGameDetail(
  id: string
): Promise<GameDetailResponse | null> {
  const parsed = parseGameId(id);
  if (!parsed) return null;

  // One summary call rebuilds the card (if needed) and fills boxscore stats.
  try {
    const summary = await espnClient.getGameSummary(
      parsed.league,
      parsed.eventId
    );
    const cachedGame = memoryGet<Game>(`svc:game:${id}`);
    const game =
      cachedGame ?? transformSummaryToGame(summary, parsed.league);
    if (!game) return null;
    if (!cachedGame) {
      memorySet(
        `svc:game:${id}`,
        game,
        game.status === "live"
          ? CACHE_TTL.LIVE_GAME
          : game.status === "final"
            ? CACHE_TTL.FINAL_GAME
            : CACHE_TTL.SCHEDULED_GAME_SOON
      );
    }
    return transformSummaryToDetail(summary, game);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404) return null;

    const game = memoryGet<Game>(`svc:game:${id}`);
    if (!game) return null;
    return {
      gameId: game.id,
      league: game.league,
      header: {
        status: game.status,
        period: game.period,
        clock: game.clock,
        possession: game.possession,
      },
      compareStats: [],
      playerStats: undefined,
      statsAvailable: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}

export async function fetchAllTeams(league?: League): Promise<Team[]> {
  const leagues = leaguesFor(league);
  const results = await Promise.all(
    leagues.map((l) => espnClient.getTeams(l))
  );
  return results.flat().sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchTeamProfile(
  id: string
): Promise<TeamProfile | null> {
  const parsed = parseTeamId(id);
  if (!parsed) return null;

  const cacheKey = `svc:team:${id}`;
  const cached = memoryGet<TeamProfile>(cacheKey);
  if (cached) return cached;

  try {
    const [raw, scheduleRaw] = await Promise.all([
      espnClient.getTeamRaw(parsed.league, parsed.espnTeamId),
      espnClient.getTeamScheduleRaw(parsed.league, parsed.espnTeamId).catch(() => null),
    ]);
    const profile = transformTeamProfile(
      parsed.league,
      raw as { team?: Parameters<typeof transformTeamProfile>[1]["team"] }
    );
    if (!profile) return null;

    if (scheduleRaw) {
      const { form } = transformTeamSchedule(
        parsed.league,
        profile.team.id,
        parsed.espnTeamId,
        scheduleRaw as Parameters<typeof transformTeamSchedule>[3]
      );
      profile.form = form;
    }

    memorySet(cacheKey, profile, CACHE_TTL.TEAM_DATA);
    return profile;
  } catch {
    return null;
  }
}

export async function fetchTeamRoster(
  id: string
): Promise<PlayerProfile[]> {
  const parsed = parseTeamId(id);
  if (!parsed) return [];

  const cacheKey = `svc:roster:${id}`;
  const cached = memoryGet<PlayerProfile[]>(cacheKey);
  if (cached) return cached;

  try {
    const [teamRaw, rosterRaw] = await Promise.all([
      espnClient.getTeamRaw(parsed.league, parsed.espnTeamId).catch(() => null),
      espnClient.getTeamRosterRaw(parsed.league, parsed.espnTeamId),
    ]);
    const profile = teamRaw
      ? transformTeamProfile(
          parsed.league,
          teamRaw as { team?: Parameters<typeof transformTeamProfile>[1]["team"] }
        )
      : null;
    const team = profile?.team;
    const players = transformTeamRoster(
      parsed.league,
      id,
      team?.abbreviation ?? "TEAM",
      team?.logo_url,
      team?.color,
      team?.alternate_color,
      (rosterRaw ?? {}) as Parameters<typeof transformTeamRoster>[6]
    );
    memorySet(cacheKey, players, CACHE_TTL.TEAM_DATA);
    return players;
  } catch {
    return [];
  }
}

export async function fetchTeamPerformances(
  id: string
): Promise<TeamPerformance[]> {
  const parsed = parseTeamId(id);
  if (!parsed) return [];

  const cacheKey = `svc:team-perf:${id}`;
  const cached = memoryGet<TeamPerformance[]>(cacheKey);
  if (cached) return cached;

  try {
    const scheduleRaw = await espnClient.getTeamScheduleRaw(
      parsed.league,
      parsed.espnTeamId
    );
    const { performances } = transformTeamSchedule(
      parsed.league,
      id,
      parsed.espnTeamId,
      scheduleRaw as Parameters<typeof transformTeamSchedule>[3]
    );
    memorySet(cacheKey, performances, CACHE_TTL.SCHEDULED_GAME_SOON);
    return performances;
  } catch {
    return [];
  }
}

export async function fetchGamePro(
  id: string
): Promise<GameProContext | null> {
  const parsed = parseGameId(id);
  if (!parsed) return null;

  const cacheKey = `svc:game-pro:${id}`;
  const cached = memoryGet<GameProContext>(cacheKey);
  if (cached) return cached;

  try {
    const summary = await espnClient.getGameSummary(
      parsed.league,
      parsed.eventId
    );
    const game =
      memoryGet<Game>(`svc:game:${id}`) ??
      transformSummaryToGame(summary, parsed.league);
    if (!game) return null;

    const pro = transformGamePro(game, summary);
    const ttl =
      game.status === "live"
        ? CACHE_TTL.LIVE_GAME
        : game.status === "final"
          ? CACHE_TTL.FINAL_GAME
          : CACHE_TTL.SCHEDULED_GAME_SOON;
    memorySet(cacheKey, pro, ttl);
    return pro;
  } catch {
    return null;
  }
}

export async function fetchPlayerProfile(
  id: string
): Promise<PlayerProfile | null> {
  const parsed = parsePlayerId(id);
  if (!parsed) return null;

  const cacheKey = `svc:player:${id}`;
  const cached = memoryGet<PlayerProfile>(cacheKey);
  if (cached) return cached;

  try {
    const [athlete, overview, gamelog] = await Promise.all([
      espnClient.getAthlete(parsed.league, parsed.espnId),
      espnClient.getAthleteOverview(parsed.league, parsed.espnId).catch(() => null),
      espnClient.getAthleteGameLog(parsed.league, parsed.espnId).catch(() => null),
    ]);

    const { metrics } = overview
      ? transformSeasonMetrics(
          overview as Parameters<typeof transformSeasonMetrics>[0]
        )
      : { metrics: [] };

    const position =
      (athlete as { athlete?: { position?: { abbreviation?: string } } })
        ?.athlete?.position?.abbreviation ?? "";

    const perfs = gamelog
      ? transformGameLog(
          parsed.league,
          id,
          position,
          gamelog as Parameters<typeof transformGameLog>[3]
        )
      : [];

    const profile = transformAthleteToProfile(
      parsed.league,
      athlete as Parameters<typeof transformAthleteToProfile>[1],
      metrics,
      perfs.length
    );
    if (!profile) return null;

    memorySet(cacheKey, profile, CACHE_TTL.SCHEDULED_GAME_SOON);
    // Warm performances cache
    if (perfs.length) {
      memorySet(`svc:player-perf:${id}`, perfs, CACHE_TTL.SCHEDULED_GAME_SOON);
    }
    return profile;
  } catch {
    return null;
  }
}

export async function fetchPlayerPerformances(
  id: string
): Promise<PlayerPerformance[]> {
  const cached = memoryGet<PlayerPerformance[]>(`svc:player-perf:${id}`);
  if (cached) return cached;

  const parsed = parsePlayerId(id);
  if (!parsed) return [];

  try {
    const [athlete, gamelog] = await Promise.all([
      espnClient.getAthlete(parsed.league, parsed.espnId),
      espnClient.getAthleteGameLog(parsed.league, parsed.espnId),
    ]);
    const position =
      (athlete as { athlete?: { position?: { abbreviation?: string } } })
        ?.athlete?.position?.abbreviation ?? "";
    const perfs = transformGameLog(
      parsed.league,
      id,
      position,
      gamelog as Parameters<typeof transformGameLog>[3]
    );
    memorySet(`svc:player-perf:${id}`, perfs, CACHE_TTL.SCHEDULED_GAME_SOON);
    return perfs;
  } catch {
    return [];
  }
}

export async function fetchPlayerPro(
  id: string
): Promise<PlayerProBundle | null> {
  const profile = await fetchPlayerProfile(id);
  if (!profile) return null;
  return emptyPlayerPro(id, profile.seasonStats.metrics);
}

export async function fetchTeamPro(
  id: string
): Promise<TeamProBundle | null> {
  const parsed = parseTeamId(id);
  if (!parsed) return null;

  const cacheKey = `svc:team-pro:${id}`;
  const cached = memoryGet<TeamProBundle>(cacheKey);
  if (cached) return cached;

  try {
    const [roster, depth] = await Promise.all([
      espnClient.getTeamRosterRaw(parsed.league, parsed.espnTeamId),
      espnClient.getTeamDepthChartRaw(parsed.league, parsed.espnTeamId),
    ]);
    const pro = transformDepthAndInjuries(
      parsed.league,
      id,
      (roster ?? {}) as Parameters<typeof transformDepthAndInjuries>[2],
      (depth ?? undefined) as Parameters<typeof transformDepthAndInjuries>[3]
    );
    memorySet(cacheKey, pro, CACHE_TTL.SCHEDULED_GAME_SOON);
    return pro;
  } catch {
    return null;
  }
}

export async function searchLive(params: {
  q: string;
  type?: "all" | "players" | "teams" | "games";
}): Promise<SearchResult> {
  const q = params.q.trim();
  if (!q) return { players: [], teams: [], games: [] };

  const type = params.type ?? "all";
  const cacheKey = `svc:search:${type}:${q.toLowerCase()}`;
  const cached = memoryGet<SearchResult>(cacheKey);
  if (cached) return cached;

  const espnTypes: Array<"player" | "team"> =
    type === "players"
      ? ["player"]
      : type === "teams"
        ? ["team"]
        : type === "games"
          ? []
          : ["player", "team"];

  const [espnRaw, upcoming] = await Promise.all([
    espnTypes.length
      ? espnClient.searchEspn(q, 25, espnTypes).catch(() => ({ items: [] }))
      : Promise.resolve({ items: [] }),
    type === "players" || type === "teams"
      ? Promise.resolve([] as Game[])
      : fetchGamesForScope({
          league: "all",
          dateScope: "upcoming",
        }).catch(() => [] as Game[]),
  ]);

  const items =
    (espnRaw as { items?: Parameters<typeof transformSearchItems>[0] })
      .items ?? [];
  const { players, teams } = transformSearchItems(items);

  const ql = q.toLowerCase();
  const games =
    type === "players" || type === "teams"
      ? []
      : upcoming
          .filter((g) => {
            const hay = [
              g.home_team?.name,
              g.away_team?.name,
              g.home_team?.abbreviation,
              g.away_team?.abbreviation,
              g.home_team?.display_name,
              g.away_team?.display_name,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            return hay.includes(ql);
          })
          .slice(0, 15);

  const result: SearchResult = {
    players: type === "teams" || type === "games" ? [] : players.slice(0, 20),
    teams: type === "players" || type === "games" ? [] : teams.slice(0, 20),
    games: type === "players" || type === "teams" ? [] : games,
  };
  memorySet(cacheKey, result, 60);
  return result;
}
