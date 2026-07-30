import { LEAGUE_ENDPOINTS } from "../constants";
import type {
  League,
  ESPNScoreboard,
  Game,
  NFLDateMetadata,
  Team,
} from "../types";
import { determineNFLGameType } from "../nfl/gameTypes";
import { memoryGet, memorySet } from "./memory-cache";
import { transformScoreboard, transformTeamsPayload } from "./transform";
import { CACHE_TTL } from "../constants";

export class ESPNClient {
  private baseUrl = "https://site.api.espn.com/apis/site/v2/sports";

  private getLeaguePath(league: League): string {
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
        const _exhaustive: never = league;
        return _exhaustive;
      }
    }
  }

  private async fetchJson<T>(
    url: string,
    init?: RequestInit
  ): Promise<T> {
    const response = await fetch(url, {
      ...init,
      // Server-side only; no Next fetch cache — we own TTLs.
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const error = new Error(
        `ESPN API error: ${response.status} ${response.statusText}`
      ) as Error & { status?: number };
      error.status = response.status;
      throw error;
    }

    return response.json() as Promise<T>;
  }

  async getScoreboard(league: League, date?: string): Promise<ESPNScoreboard> {
    const cacheKey = `espn:scoreboard:${league}:${date ?? "default"}`;
    const cached = memoryGet<ESPNScoreboard>(cacheKey);
    if (cached) return cached;

    const url = new URL(LEAGUE_ENDPOINTS[league]);
    if (date) {
      url.searchParams.set("dates", date.replace(/-/g, ""));
    }
    // ESPN silently truncates without a high limit (CFB week boards cap ~99).
    url.searchParams.set("limit", "300");

    const scoreboard = await this.fetchJson<ESPNScoreboard>(url.toString());

    // Short provisional TTL; getGames will re-cache with smart TTL after transform.
    memorySet(cacheKey, scoreboard, CACHE_TTL.SCHEDULED_GAME_SOON);
    return scoreboard;
  }

  /**
   * Fetch a single game's ESPN "summary" payload by event id.
   * Includes boxscore/team stats + situation details for many sports.
   */
  async getGameSummary(league: League, eventId: string): Promise<unknown> {
    const cacheKey = `espn:summary:${league}:${eventId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;

    const leaguePath = this.getLeaguePath(league);
    const url = new URL(`${this.baseUrl}/${leaguePath}/summary`);
    url.searchParams.set("event", eventId);

    const summary = await this.fetchJson<unknown>(url.toString());
    // Prefer a longer TTL for finals; live stays hot. Status is on header.
    const state = (
      summary as {
        header?: { competitions?: Array<{ status?: { type?: { state?: string } } }> };
      }
    )?.header?.competitions?.[0]?.status?.type?.state;
    const ttl =
      state === "in"
        ? CACHE_TTL.LIVE_GAME
        : state === "post"
          ? CACHE_TTL.FINAL_GAME
          : CACHE_TTL.SCHEDULED_GAME_SOON;
    memorySet(cacheKey, summary, ttl);
    return summary;
  }

  async getTeams(league: League): Promise<Team[]> {
    const cacheKey = `espn:teams:${league}`;
    const cached = memoryGet<Team[]>(cacheKey);
    if (cached) return cached;

    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams?limit=500`;
    const payload = await this.fetchJson<{
      sports?: Array<{
        leagues?: Array<{
          teams?: Array<{ team: Record<string, unknown> }>;
        }>;
      }>;
    }>(url);

    const teams = transformTeamsPayload(
      payload as Parameters<typeof transformTeamsPayload>[0],
      league
    );
    memorySet(cacheKey, teams, CACHE_TTL.TEAM_DATA);
    return teams;
  }

  async getTeamRaw(league: League, espnTeamId: string): Promise<unknown> {
    const cacheKey = `espn:team:${league}:${espnTeamId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams/${espnTeamId}`;
    const payload = await this.fetchJson<unknown>(url);
    memorySet(cacheKey, payload, CACHE_TTL.TEAM_DATA);
    return payload;
  }

  async getTeamRosterRaw(league: League, espnTeamId: string): Promise<unknown> {
    const cacheKey = `espn:roster:${league}:${espnTeamId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams/${espnTeamId}/roster`;
    const payload = await this.fetchJson<unknown>(url);
    memorySet(cacheKey, payload, CACHE_TTL.TEAM_DATA);
    return payload;
  }

  async getTeamScheduleRaw(
    league: League,
    espnTeamId: string
  ): Promise<unknown> {
    const cacheKey = `espn:schedule:${league}:${espnTeamId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams/${espnTeamId}/schedule`;
    const payload = await this.fetchJson<unknown>(url);
    // Schedule shifts more often near gameday.
    memorySet(cacheKey, payload, CACHE_TTL.SCHEDULED_GAME_SOON);
    return payload;
  }

  async getTeamDepthChartRaw(
    league: League,
    espnTeamId: string
  ): Promise<unknown> {
    const cacheKey = `espn:depth:${league}:${espnTeamId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams/${espnTeamId}/depthcharts`;
    try {
      const payload = await this.fetchJson<unknown>(url);
      memorySet(cacheKey, payload, CACHE_TTL.TEAM_DATA);
      return payload;
    } catch {
      return null;
    }
  }

  private commonAthleteBase(league: League, espnAthleteId: string): string {
    const path = this.getLeaguePath(league);
    return `https://site.web.api.espn.com/apis/common/v3/sports/${path}/athletes/${espnAthleteId}`;
  }

  async getAthlete(league: League, espnAthleteId: string): Promise<unknown> {
    const cacheKey = `espn:athlete:${league}:${espnAthleteId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const payload = await this.fetchJson<unknown>(
      this.commonAthleteBase(league, espnAthleteId)
    );
    memorySet(cacheKey, payload, CACHE_TTL.TEAM_DATA);
    return payload;
  }

  async getAthleteOverview(
    league: League,
    espnAthleteId: string
  ): Promise<unknown> {
    const cacheKey = `espn:athlete-ov:${league}:${espnAthleteId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const url = `${this.commonAthleteBase(league, espnAthleteId)}/overview`;
    const payload = await this.fetchJson<unknown>(url);
    memorySet(cacheKey, payload, CACHE_TTL.SCHEDULED_GAME_SOON);
    return payload;
  }

  async getAthleteGameLog(
    league: League,
    espnAthleteId: string
  ): Promise<unknown> {
    const cacheKey = `espn:athlete-gl:${league}:${espnAthleteId}`;
    const cached = memoryGet<unknown>(cacheKey);
    if (cached) return cached;
    const url = `${this.commonAthleteBase(league, espnAthleteId)}/gamelog`;
    const payload = await this.fetchJson<unknown>(url);
    memorySet(cacheKey, payload, CACHE_TTL.SCHEDULED_GAME_SOON);
    return payload;
  }

  /**
   * ESPN common search requires `type=player|team` for useful results —
   * untyped queries often return empty.
   */
  async searchEspn(
    query: string,
    limit = 20,
    types: Array<"player" | "team"> = ["player", "team"]
  ): Promise<{ items: unknown[] }> {
    const q = query.trim();
    if (!q) return { items: [] };
    const cacheKey = `espn:search:${q.toLowerCase()}:${types.join(",")}:${limit}`;
    const cached = memoryGet<{ items: unknown[] }>(cacheKey);
    if (cached) return cached;

    const settled = await Promise.allSettled(
      types.map(async (type) => {
        const url = new URL(
          "https://site.web.api.espn.com/apis/common/v3/search"
        );
        url.searchParams.set("query", q);
        url.searchParams.set("limit", String(limit));
        url.searchParams.set("type", type);
        return this.fetchJson<{ items?: unknown[] }>(url.toString());
      })
    );

    const items: unknown[] = [];
    for (const result of settled) {
      if (result.status === "fulfilled") {
        items.push(...(result.value.items ?? []));
      }
    }
    const payload = { items };
    memorySet(cacheKey, payload, 120);
    return payload;
  }

  async getGames(league: League, date?: string): Promise<Game[]> {
    const scoreboard = await this.getScoreboard(league, date);
    const games = transformScoreboard(scoreboard, league);
    const ttl = smartGamesTtl(games);
    // Refresh scoreboard cache with status-aware TTL.
    memorySet(`espn:scoreboard:${league}:${date ?? "default"}`, scoreboard, ttl);
    memorySet(`espn:games:${league}:${date ?? "default"}`, games, ttl);
    return games;
  }

  /**
   * Fetch a CFB/NFL week board (seasontype + week). Still ESPN-capped ~99,
   * so pair with day-by-day for full slates.
   */
  async getGamesByWeek(
    league: League,
    week: number,
    seasonType = 2
  ): Promise<Game[]> {
    const cacheKey = `espn:week:${league}:${seasonType}:${week}`;
    const cached = memoryGet<Game[]>(cacheKey);
    if (cached) return cached;

    const url = new URL(LEAGUE_ENDPOINTS[league]);
    url.searchParams.set("seasontype", String(seasonType));
    url.searchParams.set("week", String(week));
    url.searchParams.set("limit", "300");
    const scoreboard = await this.fetchJson<ESPNScoreboard>(url.toString());
    const games = transformScoreboard(scoreboard, league);
    memorySet(cacheKey, games, smartGamesTtl(games));
    return games;
  }

  async getNFLMetadata(date?: string): Promise<NFLDateMetadata[]> {
    const scoreboard = await this.getScoreboard("NFL", date);
    return this.extractNFLMetadataFromScoreboard(scoreboard);
  }

  extractNFLMetadataFromScoreboard(
    scoreboard: ESPNScoreboard
  ): NFLDateMetadata[] {
    const metadataMap = new Map<string, NFLDateMetadata>();

    scoreboard.events.forEach((event) => {
      const gameDate = event.date.split("T")[0];
      const dayOfWeek = new Date(event.date).getUTCDay();
      const week = event.week?.number ?? 1;
      const seasonType = event.season?.type ?? 2;
      const gameType = determineNFLGameType(event, dayOfWeek);

      const existing = metadataMap.get(gameDate);
      if (
        !existing ||
        (gameType !== "regular" && existing.gameType === "regular")
      ) {
        metadataMap.set(gameDate, {
          date: gameDate,
          week,
          seasonType,
          gameType,
        });
      }
    });

    return Array.from(metadataMap.values());
  }

  async getGamesWithNFLMetadata(date?: string): Promise<{
    games: Game[];
    metadata: NFLDateMetadata[];
  }> {
    const scoreboard = await this.getScoreboard("NFL", date);
    return {
      games: transformScoreboard(scoreboard, "NFL"),
      metadata: this.extractNFLMetadataFromScoreboard(scoreboard),
    };
  }
}

function smartGamesTtl(games: Game[]): number {
  if (!games.length) return CACHE_TTL.SCHEDULED_GAME_SOON;
  if (games.some((g) => g.status === "live")) return CACHE_TTL.LIVE_GAME;
  if (games.every((g) => g.status === "final" || g.status === "cancelled")) {
    return CACHE_TTL.FINAL_GAME;
  }

  const now = Date.now();
  let nearest = Infinity;
  for (const g of games) {
    if (g.status !== "scheduled") continue;
    const t = new Date(g.scheduled_date).getTime();
    if (Number.isFinite(t)) nearest = Math.min(nearest, t);
  }
  if (!Number.isFinite(nearest)) return CACHE_TTL.SCHEDULED_GAME_FAR;
  const hours = (nearest - now) / 3_600_000;
  if (hours < 0) return CACHE_TTL.LIVE_GAME;
  if (hours < 24) return CACHE_TTL.SCHEDULED_GAME_SOON;
  return CACHE_TTL.SCHEDULED_GAME_FAR;
}

export const espnClient = new ESPNClient();
