import type {
  BetStatus,
  BetType,
  BetSide,
  DateScope,
  FantasyPlayer,
  FantasySeasonSummary,
  Game,
  GameDetailResponse,
  GameProContext,
  GamesFilter,
  League,
  PlayerAverageGroup,
  PlayerCareerSeason,
  PlayerPerformance,
  PlayerProfile,
  PlayerProBundle,
  PlayerSplits,
  Profile,
  RankedMetric,
  SearchResult,
  SearchType,
  Sportsbook,
  StatSplit,
  Team,
  TeamBenchmarkSplit,
  TeamPerformance,
  TeamProBundle,
  TeamProfile,
  UserBet,
} from "@/lib/types";

export interface GetGamesParams {
  league?: League | "all";
  dateScope: DateScope;
  filter?: GamesFilter;
  /** When set, return games involving this team id */
  teamId?: string;
  /** IANA timezone for day boundaries (profile or device). */
  timezone?: string;
}

export interface CreateBetInput {
  game_id: string;
  bet_type: Exclude<BetType, "parlay">;
  bet_side?: BetSide;
  team_id?: string;
  amount: number;
  odds: number;
  line?: number;
  description?: string;
  sportsbook?: Sportsbook | string;
  prop_description?: string;
  prop_target?: string;
  prop_value?: number;
}

export interface UpdateBetInput {
  amount?: number;
  odds?: number;
  line?: number;
  sportsbook?: Sportsbook | string;
  status?: BetStatus;
  result_amount?: number;
  description?: string;
}

export interface SearchParams {
  q: string;
  type?: SearchType;
}

export interface SportsDataProvider {
  getGames(params: GetGamesParams): Promise<{
    games: Game[];
    watchlist: string[];
  }>;
  getGame(id: string): Promise<Game | null>;
  getGameDetail(id: string): Promise<GameDetailResponse | null>;
  getTeams(league?: League): Promise<Team[]>;
  getTeam(id: string): Promise<TeamProfile | null>;
  getTeamRoster(id: string): Promise<PlayerProfile[]>;
  getTeamPerformances(id: string): Promise<TeamPerformance[]>;
  getTeamSplits(id: string): Promise<StatSplit[]>;
  /** Team stats measured against the rest of its league, per window. */
  getTeamBenchmarks(id: string): Promise<TeamBenchmarkSplit[]>;
  /** Roster per-game averages, grouped by position. */
  getTeamPlayerAverages(id: string): Promise<PlayerAverageGroup[]>;
  getFantasyRoster(): Promise<FantasyPlayer[]>;
  search(params: SearchParams): Promise<SearchResult>;
  getPlayer(id: string): Promise<PlayerProfile | null>;
  getPlayerPerformances(id: string): Promise<PlayerPerformance[]>;
  getPlayerSplits(id: string): Promise<PlayerSplits | null>;
  getPlayerFantasy(id: string): Promise<FantasySeasonSummary | null>;
  getPlayerCareer(id: string): Promise<PlayerCareerSeason[]>;
  getCompareMetrics(
    kind: "player" | "team",
    id: string
  ): Promise<RankedMetric[]>;
  /** Matchup, usage, injury, trends, advanced for a player. */
  getPlayerPro(id: string): Promise<PlayerProBundle | null>;
  /** Depth chart, injury report, advanced team metrics. */
  getTeamPro(id: string): Promise<TeamProBundle | null>;
  /** Markets, PBP, H2H, key matchups for a game. */
  getGamePro(id: string): Promise<GameProContext | null>;
  getBets(): Promise<UserBet[]>;
  createBet(input: CreateBetInput): Promise<UserBet>;
  updateBet(id: string, input: UpdateBetInput): Promise<UserBet>;
  deleteBet(id: string): Promise<void>;
  getWatchlist(): Promise<string[]>;
  toggleWatch(
    gameId: string
  ): Promise<{ watching: boolean; watchlist: string[] }>;
  getProfile(): Promise<Profile>;
  updateProfile(updates: Partial<Profile>): Promise<Profile>;
  getFavoriteTeams(): Promise<string[]>;
  setFavoriteTeams(teamIds: string[]): Promise<string[]>;
}
