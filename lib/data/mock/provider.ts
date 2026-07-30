import { calculateLiveResult } from "@/lib/betting/calculations";
import type {
  CreateBetInput,
  SportsDataProvider,
  UpdateBetInput,
  GetGamesParams,
} from "@/lib/data/provider";
import {
  DEFAULT_FAVORITE_TEAMS,
  DEFAULT_PREFERRED_LEAGUES,
  MOCK_TEAMS,
  buildGameDetail,
  buildMockFantasyRoster,
  getMockGames,
  buildSeedBets,
} from "@/lib/data/mock/fixtures";
import {
  getComparePlayerMetrics,
  getCompareTeamMetrics,
  getExpandedPerformances,
  getPlayerCareer,
  getPlayerFantasy,
  getPlayerSplits,
  getTeamPerformances,
  getTeamProfile,
  getTeamRoster,
  getTeamBenchmarks,
  getEnrichedPlayer,
  resolvePlayer,
  getTeamPlayerAverages,
  getTeamSplits,
} from "@/lib/data/mock/dashboards";
import {
  getGameProContext,
  getPlayerProBundle,
  getTeamProBundle,
} from "@/lib/data/mock/pro";
import {
  getPlayerById,
  searchPlayers,
  searchTeamsFromList,
} from "@/lib/data/mock/players";
import { readJson, writeJson } from "@/lib/data/mock/storage";
import type {
  DateScope,
  Game,
  Profile,
  UserBet,
} from "@/lib/types";

const GAMES = getMockGames();
const FANTASY = buildMockFantasyRoster();

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function matchesScope(game: Game, scope: DateScope): boolean {
  const gameDay = startOfDay(new Date(game.scheduled_date));
  const today = startOfDay(new Date());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const previousStart = new Date(today);
  previousStart.setDate(previousStart.getDate() - 8);
  const previousEnd = new Date(today);
  previousEnd.setDate(previousEnd.getDate() - 2);

  if (scope === "yesterday") {
    return gameDay.getTime() === yesterday.getTime();
  }
  if (scope === "today") {
    return gameDay.getTime() === today.getTime();
  }
  if (scope === "previous") {
    return (
      gameDay.getTime() >= previousStart.getTime() &&
      gameDay.getTime() <= previousEnd.getTime()
    );
  }
  // upcoming: tomorrow and beyond
  return gameDay.getTime() > today.getTime();
}

function ensureBets(): UserBet[] {
  const existing = readJson<UserBet[] | null>("bets", null);
  if (existing) {
    return existing.map((bet) => ({
      ...bet,
      game: GAMES.find((g) => g.id === bet.game_id) ?? bet.game,
    }));
  }
  const seeded = buildSeedBets(GAMES);
  writeJson("bets", seeded);
  return seeded;
}

function saveBets(bets: UserBet[]): void {
  writeJson(
    "bets",
    bets.map(({ game: _g, team: _t, ...rest }) => rest)
  );
}

function ensureWatchlist(): string[] {
  const existing = readJson<string[] | null>("watchlist", null);
  if (existing) return existing;
  const seed = ["game-t1", "game-t3"];
  writeJson("watchlist", seed);
  return seed;
}

function ensureProfile(): Profile {
  const existing = readJson<Profile | null>("profile", null);
  // Profiles stored before landing preferences existed lack these fields;
  // fill them in rather than forcing the user to reset.
  if (existing) {
    return {
      ...existing,
      preferred_leagues: existing.preferred_leagues ?? DEFAULT_PREFERRED_LEAGUES,
      default_league: existing.default_league ?? "all",
      default_filter: existing.default_filter ?? "all",
    };
  }

  const stamp = new Date().toISOString();
  const profile: Profile = {
    id: "local",
    favorite_teams: DEFAULT_FAVORITE_TEAMS,
    preferred_leagues: DEFAULT_PREFERRED_LEAGUES,
    default_league: "all",
    default_filter: "all",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    created_at: stamp,
    updated_at: stamp,
  };
  writeJson("profile", profile);
  return profile;
}

function settleBets(bets: UserBet[]): UserBet[] {
  return bets.map((bet) => {
    if (bet.status !== "pending") return bet;
    const game = GAMES.find((g) => g.id === bet.game_id);
    if (!game || game.status !== "final") return bet;
    const result = calculateLiveResult({ ...bet, game }, game);
    if (result.status === "pending") return bet;
    return {
      ...bet,
      status: result.status,
      result_amount: result.resultAmount,
      settled_at: new Date().toISOString(),
      game,
    };
  });
}

export const mockProvider: SportsDataProvider = {
  async getGames(params: GetGamesParams) {
    const watchlist = ensureWatchlist();
    const profile = ensureProfile();
    let games = GAMES.filter((g) => matchesScope(g, params.dateScope));

    if (params.teamId) {
      games = games.filter(
        (g) =>
          g.home_team_id === params.teamId || g.away_team_id === params.teamId
      );
    } else {
      if (params.league && params.league !== "all") {
        games = games.filter((g) => g.league === params.league);
      }

      const filter = params.filter ?? "all";
      if (filter === "teams") {
        const favs = new Set(profile.favorite_teams ?? []);
        games = games.filter(
          (g) => favs.has(g.home_team_id) || favs.has(g.away_team_id)
        );
      } else if (filter === "leagues") {
        const leagues = new Set(profile.preferred_leagues ?? []);
        // An empty preference means "no opinion", not "show nothing".
        if (leagues.size > 0) {
          games = games.filter((g) => leagues.has(g.league));
        }
      } else if (filter === "watching") {
        const set = new Set(watchlist);
        games = games.filter((g) => set.has(g.id));
      }
    }

    games = [...games].sort(
      (a, b) =>
        new Date(a.scheduled_date).getTime() -
        new Date(b.scheduled_date).getTime()
    );

    return { games, watchlist };
  },

  async getGame(id) {
    return GAMES.find((g) => g.id === id) ?? null;
  },

  async getGameDetail(id) {
    const g = GAMES.find((x) => x.id === id);
    if (!g) return null;
    return buildGameDetail(g);
  },

  async getTeams(league) {
    if (!league) return MOCK_TEAMS;
    return MOCK_TEAMS.filter((t) => t.league === league);
  },

  async getTeam(id) {
    return getTeamProfile(id);
  },

  async getTeamRoster(id) {
    return getTeamRoster(id);
  },

  async getTeamPerformances(id) {
    return getTeamPerformances(id);
  },

  async getTeamBenchmarks(id) {
    return getTeamBenchmarks(id);
  },

  async getTeamPlayerAverages(id) {
    return getTeamPlayerAverages(id);
  },

  async getTeamSplits(id) {
    return getTeamSplits(id);
  },

  async getFantasyRoster() {
    return FANTASY;
  },

  async search({ q, type = "all" }) {
    const wantPlayers = type === "all" || type === "players";
    const wantTeams = type === "all" || type === "teams";
    const wantGames = type === "all" || type === "games";
    const ql = q.trim().toLowerCase();
    const games = wantGames
      ? GAMES.filter((g) => {
          if (!ql) return false;
          const hay = [
            g.home_team?.name,
            g.away_team?.name,
            g.home_team?.abbreviation,
            g.away_team?.abbreviation,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(ql);
        }).slice(0, 15)
      : [];
    return {
      players: wantPlayers ? searchPlayers(q) : [],
      teams: wantTeams ? searchTeamsFromList(MOCK_TEAMS, q) : [],
      games,
    };
  },

  async getPlayer(id) {
    return getEnrichedPlayer(id);
  },

  async getPlayerPerformances(id) {
    return getExpandedPerformances(id);
  },

  async getPlayerSplits(id) {
    return getPlayerSplits(id);
  },

  async getPlayerFantasy(id) {
    return getPlayerFantasy(id);
  },

  async getPlayerCareer(id) {
    return getPlayerCareer(id);
  },

  async getCompareMetrics(kind, id) {
    return kind === "player"
      ? getComparePlayerMetrics(id)
      : getCompareTeamMetrics(id);
  },

  async getPlayerPro(id) {
    return getPlayerProBundle(id);
  },

  async getTeamPro(id) {
    return getTeamProBundle(id);
  },

  async getGamePro(id) {
    return getGameProContext(id);
  },

  async getBets() {
    const raw = ensureBets();
    const bets = settleBets(raw);
    const settledChanged = bets.some((bet, i) => {
      const prev = raw[i];
      return (
        !prev ||
        bet.status !== prev.status ||
        bet.result_amount !== prev.result_amount ||
        bet.settled_at !== prev.settled_at
      );
    });
    if (settledChanged) {
      saveBets(bets);
    }
    return bets.map((bet) => ({
      ...bet,
      game: GAMES.find((g) => g.id === bet.game_id) ?? bet.game,
      team:
        MOCK_TEAMS.find((t) => t.id === bet.team_id) ??
        bet.team ??
        bet.game?.home_team,
    }));
  },

  async createBet(input: CreateBetInput) {
    const game = GAMES.find((g) => g.id === input.game_id);
    if (!game) throw new Error("Game not found");
    const stamp = new Date().toISOString();
    // Closing line drifts slightly from open for CLV journal demos.
    const closeDrift = (input.line ?? 0) + 0.5;
    const bet: UserBet = {
      id: `bet-${crypto.randomUUID()}`,
      user_id: "local",
      game_id: input.game_id,
      game,
      bet_type: input.bet_type,
      bet_side: input.bet_side,
      team_id: input.team_id,
      team: MOCK_TEAMS.find((t) => t.id === input.team_id),
      amount: input.amount,
      odds: input.odds,
      line: input.line,
      open_odds: input.odds,
      open_line: input.line,
      closing_odds: input.odds - 5,
      closing_line:
        input.line !== undefined ? closeDrift : undefined,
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
    const bets = ensureBets();
    bets.unshift(bet);
    saveBets(bets);
    return bet;
  },

  async updateBet(id: string, input: UpdateBetInput) {
    const bets = ensureBets();
    const idx = bets.findIndex((b) => b.id === id);
    if (idx < 0) throw new Error("Bet not found");
    const updated: UserBet = {
      ...bets[idx],
      ...input,
      updated_at: new Date().toISOString(),
      game: GAMES.find((g) => g.id === bets[idx].game_id) ?? bets[idx].game,
    };
    bets[idx] = updated;
    saveBets(bets);
    return updated;
  },

  async deleteBet(id: string) {
    const bets = ensureBets().filter((b) => b.id !== id);
    saveBets(bets);
  },

  async getWatchlist() {
    return ensureWatchlist();
  },

  async toggleWatch(gameId: string) {
    const list = ensureWatchlist();
    const set = new Set(list);
    let watching: boolean;
    if (set.has(gameId)) {
      set.delete(gameId);
      watching = false;
    } else {
      set.add(gameId);
      watching = true;
    }
    const next = Array.from(set);
    writeJson("watchlist", next);
    return { watching, watchlist: next };
  },

  async getProfile() {
    return ensureProfile();
  },

  async updateProfile(updates) {
    const current = ensureProfile();
    const next: Profile = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    writeJson("profile", next);
    return next;
  },

  async getFavoriteTeams() {
    return ensureProfile().favorite_teams ?? [];
  },

  async setFavoriteTeams(teamIds: string[]) {
    await this.updateProfile({ favorite_teams: teamIds });
    return teamIds;
  },
};
