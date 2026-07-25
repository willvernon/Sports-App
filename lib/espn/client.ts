import { LEAGUE_ENDPOINTS } from "../constants";
import type {
  League,
  ESPNScoreboard,
  Game,
  GameStatus,
  NFLDateMetadata,
} from "../types";
import { determineNFLGameType } from "../nfl/gameTypes";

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

  async getScoreboard(league: League, date?: string): Promise<ESPNScoreboard> {
    const url = new URL(LEAGUE_ENDPOINTS[league]);

    if (date) {
      url.searchParams.set("dates", date.replace(/-/g, ""));
    }

    // Use no-store to avoid Next.js fetch cache - we handle caching in Redis
    // This ensures fresh data from ESPN for live game updates
    const response = await fetch(url.toString(), {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`ESPN API error: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Fetch a single game's ESPN "summary" payload by event id.
   * This includes boxscore/team stats + situation details for many sports.
   */
  async getGameSummary(league: League, eventId: string): Promise<any> {
    const leaguePath = this.getLeaguePath(league);
    const url = new URL(`${this.baseUrl}/${leaguePath}/summary`);
    url.searchParams.set("event", eventId);

    const response = await fetch(url.toString(), { cache: "no-store" });

    if (!response.ok) {
      const error = new Error(
        `ESPN Summary API error: ${response.status} ${response.statusText}`
      ) as Error & { status?: number };
      error.status = response.status;
      throw error;
    }

    return response.json();
  }

  async getTeams(league: League): Promise<any> {
    const leaguePath = this.getLeaguePath(league);
    const url = `${this.baseUrl}/${leaguePath}/teams?limit=500`;

    const response = await fetch(url, {
      next: { revalidate: 604800 }, // Cache for 7 days
    });

    if (!response.ok) {
      throw new Error(`ESPN Teams API error: ${response.statusText}`);
    }

    return response.json();
  }

  async getGames(league: League, date?: string): Promise<Game[]> {
    const scoreboard = await this.getScoreboard(league, date);
    return this.transformGames(scoreboard, league);
  }

  async getNFLMetadata(date?: string): Promise<NFLDateMetadata[]> {
    const scoreboard = await this.getScoreboard("NFL", date);
    return this.extractNFLMetadataFromScoreboard(scoreboard);
  }

  /**
   * Extracts NFL metadata from an existing scoreboard without re-fetching
   * Use this when you already have scoreboard data to avoid N+1 queries
   */
  extractNFLMetadataFromScoreboard(
    scoreboard: ESPNScoreboard
  ): NFLDateMetadata[] {
    const metadataMap = new Map<string, NFLDateMetadata>();

    scoreboard.events.forEach((event) => {
      const gameDate = event.date.split("T")[0];
      const dayOfWeek = new Date(event.date).getDay();
      const week = event.week?.number ?? 1;
      const seasonType = event.season?.type ?? 2;
      const gameType = determineNFLGameType(event, dayOfWeek);

      // Only add if we don't have metadata for this date yet, or if this is a special game type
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

  /**
   * Gets games and NFL metadata in a single scoreboard fetch
   * Use this to avoid N+1 queries when you need both
   */
  async getGamesWithNFLMetadata(date?: string): Promise<{
    games: Game[];
    metadata: NFLDateMetadata[];
  }> {
    const scoreboard = await this.getScoreboard("NFL", date);
    return {
      games: this.transformGames(scoreboard, "NFL"),
      metadata: this.extractNFLMetadataFromScoreboard(scoreboard),
    };
  }

  private transformGames(scoreboard: ESPNScoreboard, league: League): Game[] {
    return scoreboard.events.map((event) => {
      const competition = event.competitions[0];
      const homeTeam = competition.competitors.find(
        (c) => c.homeAway === "home"
      );
      const awayTeam = competition.competitors.find(
        (c) => c.homeAway === "away"
      );

      const status = this.mapStatus(competition.status);
      const possessionRaw = competition.situation?.possession;
      const homeTeamId = homeTeam?.team.id;
      const awayTeamId = awayTeam?.team.id;
      const homeCompetitorId = homeTeam?.id;
      const awayCompetitorId = awayTeam?.id;

      // Map possession to "home" | "away" | undefined
      // ESPN can return: team id, competitor id, or string like "home"/"away"
      const possession = this.mapPossession(
        possessionRaw,
        homeTeamId,
        awayTeamId,
        homeCompetitorId,
        awayCompetitorId
      );

      return {
        id: event.id,
        espn_id: event.id,
        league,
        home_team_id: homeTeam?.team.id || "",
        away_team_id: awayTeam?.team.id || "",
        home_team: homeTeam
          ? {
              id: homeTeam.team.id,
              espn_id: homeTeam.team.id,
              league,
              name: homeTeam.team.displayName,
              abbreviation: homeTeam.team.abbreviation,
              display_name: homeTeam.team.shortDisplayName,
              logo_url: homeTeam.team.logo,
              color: homeTeam.team.color,
              alternate_color: homeTeam.team.alternateColor,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }
          : undefined,
        away_team: awayTeam
          ? {
              id: awayTeam.team.id,
              espn_id: awayTeam.team.id,
              league,
              name: awayTeam.team.displayName,
              abbreviation: awayTeam.team.abbreviation,
              display_name: awayTeam.team.shortDisplayName,
              logo_url: awayTeam.team.logo,
              color: awayTeam.team.color,
              alternate_color: awayTeam.team.alternateColor,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }
          : undefined,
        scheduled_date: competition.date,
        status,
        home_score: homeTeam ? parseInt(homeTeam.score) : undefined,
        away_score: awayTeam ? parseInt(awayTeam.score) : undefined,
        period: competition.status.period
          ? `Q${competition.status.period}`
          : undefined,
        clock: competition.status.displayClock,
        possession,
        down: competition.situation?.down,
        distance: competition.situation?.distance,
        venue_name: competition.venue?.fullName,
        venue_city: competition.venue?.address.city,
        broadcast: competition.broadcasts?.[0]?.names.join(", "),
        odds_home_ml: competition.odds?.[0]?.homeTeamOdds?.moneyLine,
        odds_away_ml: competition.odds?.[0]?.awayTeamOdds?.moneyLine,
        odds_spread: competition.odds?.[0]?.spread,
        odds_total: competition.odds?.[0]?.overUnder,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    });
  }

  private mapStatus(status: {
    type?: {
      state?: string;
      name?: string;
      description?: string;
      completed?: boolean;
    };
    period?: number;
    displayClock?: string;
  }): GameStatus {
    const state = status.type?.state?.toLowerCase().trim();
    const name = status.type?.name?.toUpperCase().trim();
    const description = status.type?.description?.toLowerCase().trim();

    // Handle explicit non-standard statuses first
    if (name?.includes("POSTPON") || description?.includes("postpon")) {
      return "postponed";
    }

    if (name?.includes("CANCEL") || description?.includes("cancel")) {
      return "cancelled";
    }

    // Final/complete
    if (
      state === "post" ||
      status.type?.completed === true ||
      name?.includes("FINAL") ||
      description === "final"
    ) {
      return "final";
    }

    // In progress / live
    if (
      state === "in" ||
      name?.includes("IN_PROGRESS") ||
      description?.includes("in progress")
    ) {
      return "live";
    }

    // Fallback: if ESPN marks the game as not completed but provides period/clock
    // treat it as live to avoid missing the LIVE indicator.
    if (
      status.type?.completed === false &&
      (typeof status.period === "number" ? status.period > 0 : false) &&
      status.displayClock &&
      status.displayClock !== "0:00"
    ) {
      return "live";
    }

    // Scheduled
    if (
      state === "pre" ||
      name?.includes("SCHEDULED") ||
      description?.includes("scheduled")
    ) {
      return "scheduled";
    }

    return "scheduled";
  }

  /**
   * Maps ESPN possession value to "home" | "away" | undefined
   * ESPN can return: team id, competitor id, or string like "home"/"away"
   */
  private mapPossession(
    possession: string | undefined,
    homeTeamId: string | undefined,
    awayTeamId: string | undefined,
    homeCompetitorId: string | undefined,
    awayCompetitorId: string | undefined
  ): "home" | "away" | undefined {
    if (!possession) return undefined;

    const normalized = possession.toLowerCase().trim();

    // Check for direct "home"/"away" string values
    if (normalized === "home") return "home";
    if (normalized === "away") return "away";

    // Check against team IDs and competitor IDs
    if (possession === homeTeamId || possession === homeCompetitorId) {
      return "home";
    }
    if (possession === awayTeamId || possession === awayCompetitorId) {
      return "away";
    }

    return undefined;
  }
}

export const espnClient = new ESPNClient();
