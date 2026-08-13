/**
 * Hybrid live provider: ESPN for scores/teams/game detail, mock for user data.
 *
 * Components keep calling getProvider() on the client. Sports payloads come
 * from our /api/* routes (server → ESPN); bets/profile/watchlist stay local.
 */

import type {
  CreateBetInput,
  GetGamesParams,
  SportsDataProvider,
  UpdateBetInput,
} from "@/lib/data/provider";
import { mockProvider } from "@/lib/data/mock/provider";
import type {
  DateScope,
  Game,
  GameDetailResponse,
  GameProContext,
  GamesFilter,
  League,
  PlayerPerformance,
  PlayerProfile,
  PlayerProBundle,
  Profile,
  SearchResult,
  SearchType,
  Team,
  TeamPerformance,
  TeamProBundle,
  TeamProfile,
  UserBet,
} from "@/lib/types";
import {
  calculateLiveResult,
  validateBetAmount,
  validateLine,
  validateOdds,
} from "@/lib/betting/calculations";
import { readJson, writeJson } from "@/lib/data/mock/storage";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

function persistBets(bets: UserBet[]) {
  writeJson(
    "bets",
    bets.map(({ game: _g, team: _t, ...rest }) => rest)
  );
}

/** Mock fixture team ids → live ESPN-prefixed ids for existing local profiles. */
const MOCK_FAVORITE_MAP: Record<string, string> = {
  "nfl-kc": "NFL-12",
  "nfl-buf": "NFL-2",
  "nfl-sf": "NFL-25",
  "nfl-det": "NFL-8",
  "nfl-phi": "NFL-21",
  "nfl-dal": "NFL-6",
  "nfl-bal": "NFL-33",
  "nfl-cin": "NFL-4",
  "nba-bos": "NBA-2",
  "nba-nyk": "NBA-18",
  "nba-lal": "NBA-13",
  "nba-den": "NBA-7",
  "nba-gsw": "NBA-9",
  "nba-mia": "NBA-14",
  "cfb-ala": "CFB-333",
  "cfb-uga": "CFB-61",
  "cfb-osu": "CFB-194",
  "cfb-mich": "CFB-130",
  "cfb-tex": "CFB-251",
  "cfb-usc": "CFB-30",
  "cbb-duke": "CBB-150",
  "cbb-uk": "CBB-96",
  "cbb-ku": "CBB-2305",
  "cbb-unc": "CBB-153",
};

function migrateFavoriteIds(ids: string[] | undefined): string[] {
  if (!ids?.length) return [];
  return ids.map((id) => MOCK_FAVORITE_MAP[id] ?? id);
}

function apiBase(): string {
  if (typeof window !== "undefined") return "";
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

async function apiGet<T>(
  path: string,
  init?: { cache?: RequestCache }
): Promise<T> {
  const url = `${apiBase()}${path}`;
  // Prefer the route's Cache-Control (CDN) for scoreboard GETs; still no-store
  // by default for detail/user-sensitive paths when callers opt in.
  const res = await fetch(url, {
    cache: init?.cache ?? "default",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ApiError(
      res.status,
      `API ${path} failed: ${res.status}${body ? ` ${body.slice(0, 120)}` : ""}`
    );
  }
  return res.json() as Promise<T>;
}

function clientTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

function applyUserFilters(
  games: Game[],
  params: GetGamesParams,
  profile: Profile,
  watchlist: string[]
): Game[] {
  if (params.teamId) {
    return games.filter(
      (g) =>
        g.home_team_id === params.teamId || g.away_team_id === params.teamId
    );
  }

  let next = games;
  if (params.league && params.league !== "all") {
    next = next.filter((g) => g.league === params.league);
  }

  const filter: GamesFilter = params.filter ?? "all";
  if (filter === "teams") {
    const favs = new Set(migrateFavoriteIds(profile.favorite_teams));
    next = next.filter(
      (g) => favs.has(g.home_team_id) || favs.has(g.away_team_id)
    );
  } else if (filter === "leagues") {
    const leagues = new Set(profile.preferred_leagues ?? []);
    if (leagues.size > 0) {
      next = next.filter((g) => leagues.has(g.league));
    }
  } else if (filter === "watching") {
    const set = new Set(watchlist);
    next = next.filter((g) => set.has(g.id));
  }

  return next;
}

function gamesQuery(params: {
  league?: League | "all";
  dateScope: DateScope;
  teamId?: string;
  timezone?: string;
}): string {
  const qs = new URLSearchParams();
  qs.set("league", params.league ?? "all");
  qs.set("dateScope", params.dateScope);
  if (params.teamId) qs.set("teamId", params.teamId);
  const tz = params.timezone || clientTimezone();
  if (tz) qs.set("timezone", tz);
  return qs.toString();
}

export const liveProvider: SportsDataProvider = {
  async getGames(params: GetGamesParams) {
    const [watchlist, profile, payload] = await Promise.all([
      mockProvider.getWatchlist(),
      mockProvider.getProfile(),
      apiGet<{ games: Game[] }>(
        `/api/games?${gamesQuery({
          // Fetch broad slate; filter favorites/watching client-side.
          league: params.teamId ? "all" : params.league ?? "all",
          dateScope: params.dateScope,
          teamId: params.teamId,
          timezone: params.timezone,
        })}`
      ),
    ]);

    const games = applyUserFilters(
      payload.games ?? [],
      params,
      {
        ...profile,
        favorite_teams: migrateFavoriteIds(profile.favorite_teams),
      },
      watchlist
    );

    return { games, watchlist };
  },

  async getGame(id) {
    try {
      const data = await apiGet<{ game: Game }>(
        `/api/games/${encodeURIComponent(id)}`
      );
      return data.game;
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getGameDetail(id) {
    try {
      return await apiGet<GameDetailResponse>(
        `/api/games/${encodeURIComponent(id)}/detail`
      );
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getTeams(league) {
    const qs = league ? `?league=${league}` : "";
    const data = await apiGet<{ teams: Team[] }>(`/api/teams${qs}`);
    return data.teams;
  },

  async getTeam(id) {
    try {
      const data = await apiGet<{ profile: TeamProfile }>(
        `/api/teams/${encodeURIComponent(id)}`
      );
      return data.profile;
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getTeamRoster(id) {
    try {
      const data = await apiGet<{ roster: PlayerProfile[] }>(
        `/api/teams/${encodeURIComponent(id)}/roster`
      );
      return data.roster ?? [];
    } catch (error) {
      if (isNotFound(error)) return [];
      throw error;
    }
  },

  async getTeamPerformances(id) {
    try {
      const data = await apiGet<{ performances: TeamPerformance[] }>(
        `/api/teams/${encodeURIComponent(id)}/schedule`
      );
      return data.performances ?? [];
    } catch (error) {
      if (isNotFound(error)) return [];
      throw error;
    }
  },

  // Advanced analytics need a computed pipeline — never fill with mock IDs.
  getTeamSplits: async () => [],
  getTeamBenchmarks: async () => [],
  getTeamPlayerAverages: async () => [],
  getFantasyRoster: async () => [],

  async search(params: { q: string; type?: SearchType }) {
    const q = params.q.trim();
    if (q.length < 2) {
      return { players: [], teams: [], games: [] };
    }
    return apiGet<SearchResult>(
      `/api/search?q=${encodeURIComponent(q)}&type=${params.type ?? "all"}`
    );
  },

  async getPlayer(id) {
    try {
      const data = await apiGet<{ player: PlayerProfile }>(
        `/api/players/${encodeURIComponent(id)}`
      );
      return data.player;
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getPlayerPerformances(id) {
    try {
      const data = await apiGet<{ performances: PlayerPerformance[] }>(
        `/api/players/${encodeURIComponent(id)}/performances`
      );
      return data.performances ?? [];
    } catch (error) {
      if (isNotFound(error)) return [];
      throw error;
    }
  },

  getPlayerSplits: async () => null,
  getPlayerFantasy: async () => null,
  getPlayerCareer: async () => [],

  async getCompareMetrics(kind, id) {
    if (kind === "player") {
      const player = await this.getPlayer(id);
      return player?.seasonStats.metrics ?? [];
    }
    const team = await this.getTeam(id);
    return team?.seasonStats.metrics ?? [];
  },

  async getPlayerPro(id) {
    const player = await this.getPlayer(id);
    if (!player) return null;
    const now = new Date().toISOString();
    return {
      playerId: id,
      injury: { status: "healthy", updatedAt: now },
      usage: { gamesSampled: player.seasonStats.gamesPlayed },
      matchup: null,
      trends: {
        playerId: id,
        l5VsSeason: { label: "—", l5: "—", season: "—", delta: "—" },
        flags: [],
        sampleNote: "Trend flags require advanced feed",
      },
      situationSplits: {
        playerId: id,
        rows: [],
        sampleNote: "Situation splits require advanced feed",
        updatedAt: now,
      },
      // Don't duplicate the season strip as "advanced".
      advanced: [],
      provenance: {
        source: "ESPN player card",
        updatedAt: now,
        sampleNote: "Season metrics from ESPN · advanced edge not free",
      },
    } satisfies PlayerProBundle;
  },

  async getTeamPro(id) {
    try {
      return await apiGet<TeamProBundle>(
        `/api/teams/${encodeURIComponent(id)}/pro`
      );
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getGamePro(id) {
    try {
      return await apiGet<GameProContext>(
        `/api/games/${encodeURIComponent(id)}/pro`
      );
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async getBets() {
    const stored = readJson<UserBet[] | null>("bets", null) ?? [];
    const hydrated: UserBet[] = [];
    let settled = false;

    for (const bet of stored) {
      let game = bet.game;
      if (!game || game.id !== bet.game_id) {
        game = (await this.getGame(bet.game_id)) ?? bet.game;
      } else if (game.status === "live" || game.status === "scheduled") {
        // Refresh live/scheduled tickets so P&L tracks the scoreboard.
        game = (await this.getGame(bet.game_id)) ?? game;
      }

      let next = { ...bet, game };
      if (next.status === "pending" && game?.status === "final") {
        const result = calculateLiveResult(next, game);
        if (result.status !== "pending") {
          next = {
            ...next,
            status: result.status,
            result_amount: result.resultAmount,
            settled_at: new Date().toISOString(),
          };
          settled = true;
        }
      }
      hydrated.push(next);
    }

    if (settled) persistBets(hydrated);
    return hydrated;
  },

  async createBet(input: CreateBetInput) {
    if (!validateBetAmount(input.amount) || !validateOdds(input.odds)) {
      throw new Error("Invalid bet amount or odds");
    }
    if (!validateLine(input.line)) {
      throw new Error("Invalid line");
    }
    const game = await this.getGame(input.game_id);
    if (!game) throw new Error("Game not found");
    const stamp = new Date().toISOString();
    const bet: UserBet = {
      id: `bet-${crypto.randomUUID()}`,
      user_id: "local",
      game_id: input.game_id,
      game,
      bet_type: input.bet_type,
      bet_side: input.bet_side,
      team_id: input.team_id,
      team:
        game.home_team_id === input.team_id
          ? game.home_team
          : game.away_team_id === input.team_id
            ? game.away_team
            : undefined,
      amount: input.amount,
      odds: input.odds,
      line: input.line,
      open_odds: input.odds,
      open_line: input.line,
      closing_odds: input.odds,
      closing_line: input.line,
      units: input.amount / 100,
      description: input.description,
      sportsbook: input.sportsbook,
      prop_description: input.prop_description,
      prop_target: input.prop_target,
      prop_value: input.prop_value,
      status: "pending",
      created_at: stamp,
      updated_at: stamp,
    };
    const existing = readJson<UserBet[] | null>("bets", null) ?? [];
    const next = [bet, ...existing];
    persistBets(next);
    return bet;
  },

  async updateBet(id: string, input: UpdateBetInput) {
    if (input.amount !== undefined && !validateBetAmount(input.amount)) {
      throw new Error("Invalid bet amount");
    }
    if (input.odds !== undefined && !validateOdds(input.odds)) {
      throw new Error("Invalid odds");
    }
    if (input.line !== undefined && !validateLine(input.line)) {
      throw new Error("Invalid line");
    }
    const stored = readJson<UserBet[] | null>("bets", null) ?? [];
    const idx = stored.findIndex((bet) => bet.id === id);
    if (idx < 0) throw new Error("Bet not found");
    const updated: UserBet = {
      ...stored[idx],
      ...input,
      updated_at: new Date().toISOString(),
    };
    stored[idx] = updated;
    persistBets(stored);
    const game =
      (await this.getGame(updated.game_id)) ?? updated.game ?? stored[idx].game;
    return { ...updated, game };
  },

  async deleteBet(id: string) {
    const stored = readJson<UserBet[] | null>("bets", null) ?? [];
    persistBets(stored.filter((bet) => bet.id !== id));
  },
  getWatchlist: () => mockProvider.getWatchlist(),
  toggleWatch: (gameId: string) => mockProvider.toggleWatch(gameId),

  async getProfile() {
    const profile = await mockProvider.getProfile();
    return {
      ...profile,
      favorite_teams: migrateFavoriteIds(profile.favorite_teams),
    };
  },

  async updateProfile(updates) {
    const next = { ...updates };
    if (next.favorite_teams) {
      next.favorite_teams = migrateFavoriteIds(next.favorite_teams);
    }
    const profile = await mockProvider.updateProfile(next);
    return {
      ...profile,
      favorite_teams: migrateFavoriteIds(profile.favorite_teams),
    };
  },

  async getFavoriteTeams() {
    return migrateFavoriteIds(await mockProvider.getFavoriteTeams());
  },

  async setFavoriteTeams(teamIds) {
    return mockProvider.setFavoriteTeams(migrateFavoriteIds(teamIds));
  },
};
