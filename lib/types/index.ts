// Database types
export type League = "NFL" | "NBA" | "CFB" | "CBB";
export type GameStatus =
  | "scheduled"
  | "live"
  | "final"
  | "postponed"
  | "cancelled";
export type BetType = "moneyline" | "spread" | "total" | "prop" | "parlay";
export type BetStatus = "pending" | "won" | "lost" | "push" | "cancelled";
export type BetSide = "over" | "under" | "home" | "away";

// Sportsbook types
export type Sportsbook =
  | "DraftKings"
  | "FanDuel"
  | "BetMGM"
  | "Caesars"
  | "PointsBet"
  | "BetRivers"
  | "Barstool"
  | "WynnBET"
  | "Unibet"
  | "FOX Bet"
  | "Other";

// Prop bet types
export type PropBetType =
  | "player_points"
  | "player_rebounds"
  | "player_assists"
  | "player_touchdowns"
  | "player_passing_yards"
  | "player_rushing_yards"
  | "player_receiving_yards"
  | "player_receptions"
  | "team_total"
  | "first_to_score"
  | "custom";

// Parlay leg interface
export interface ParlayLeg {
  game_id: string;
  bet_type: "moneyline" | "spread" | "total";
  team_id?: string;
  bet_side?: BetSide;
  odds: number;
  line?: number;
  description: string;
}

export interface Team {
  id: string;
  espn_id: string;
  league: League;
  name: string;
  abbreviation: string;
  display_name: string;
  logo_url?: string;
  color?: string;
  alternate_color?: string;
  kalshi_ticker?: string;
  created_at: string;
  updated_at: string;
}

/** Conditions at kickoff, shown at a glance on the game card. */
export interface GameWeather {
  temperature_f: number;
  /** Short label, e.g. "Clear", "Light snow". */
  condition: string;
  /** Maps to an icon; keep the set small and legible at 14px. */
  icon:
    | "clear"
    | "partly_cloudy"
    | "cloudy"
    | "rain"
    | "snow"
    | "wind"
    | "fog"
    | "indoor";
  wind_mph?: number;
  precipitation_chance?: number;
  /** Domes and arenas: conditions are irrelevant, say so rather than guessing. */
  is_indoor?: boolean;
}

/**
 * Where the betting public is.
 *
 * No free API provides real bet%/money% splits — that's Action Network / VSiN
 * territory. This shape is the slot for it: today `source: "implied"` carries
 * win probability derived from the moneyline, which is real and free. When a
 * paid feed is connected it fills the same fields with `source: "consensus"`
 * and the UI needs no change.
 */
export interface BettingConsensus {
  /** 0-100, home side. Away is the remainder. */
  home_win_probability?: number;
  /** 0-100, share of tickets on the home side. Paid feeds only. */
  home_bet_percentage?: number;
  /** 0-100, share of handle on the home side. Paid feeds only. */
  home_money_percentage?: number;
  source: "implied" | "consensus";
  book?: string;
}

/** Highlighted event kinds shown as badges on game cards */
export type GameSpecialType =
  | "playoffs"
  | "all_star"
  | "championship"
  | "wild_card"
  | "divisional"
  | "conference"
  | "super_bowl"
  | "mnf"
  | "tnf";

export interface Game {
  id: string;
  espn_id: string;
  league: League;
  home_team_id: string;
  away_team_id: string;
  home_team?: Team;
  away_team?: Team;
  scheduled_date: string;
  status: GameStatus;
  home_score?: number;
  away_score?: number;
  period?: string;
  clock?: string;
  possession?: "home" | "away";
  down?: number;
  distance?: number;
  venue_name?: string;
  venue_city?: string;
  broadcast?: string;
  /** Streaming services, when they differ from the linear broadcast. */
  streaming?: string[];
  odds_home_ml?: number;
  odds_away_ml?: number;
  /** Spread applied to the HOME side: negative means home is favoured. */
  odds_spread?: number;
  odds_total?: number;
  /** Records at kickoff, e.g. "11-3". Denormalized so cards need no extra fetch. */
  home_record?: string;
  away_record?: string;
  /** Most recent results, newest last: "W" | "L" | "T". */
  home_form?: string[];
  away_form?: string[];
  weather?: GameWeather;
  consensus?: BettingConsensus;
  /** Playoffs, All-Star, championship, or NFL primetime/playoff round */
  special_type?: GameSpecialType;
  created_at: string;
  updated_at: string;
}

export interface KalshiMarket {
  id: string;
  game_id: string;
  kalshi_ticker: string;
  market_type: string;
  title: string;
  subtitle?: string;
  yes_price: number;
  no_price: number;
  yes_bid?: number;
  yes_ask?: number;
  no_bid?: number;
  no_ask?: number;
  volume?: number;
  open_interest?: number;
  strike_value?: number;
  expiration_time: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface UserBet {
  id: string;
  user_id: string;
  game_id: string;
  game?: Game;
  bet_type: BetType;
  bet_side?: BetSide;
  team_id?: string;
  team?: Team;
  amount: number;
  odds: number;
  line?: number;
  description?: string;
  kalshi_market_id?: string;
  status: BetStatus;
  result_amount?: number;
  settled_at?: string;
  created_at: string;
  updated_at: string;
  // New fields for enhanced bet tracking
  sportsbook?: Sportsbook | string;
  parlay_bets?: ParlayLeg[];
  prop_description?: string;
  prop_target?: string;
  prop_value?: number;
  /** Odds when the ticket was written — for close-line value. */
  open_odds?: number;
  /** Line when the ticket was written. */
  open_line?: number;
  /** Closing market odds (mock or from odds feed). */
  closing_odds?: number;
  closing_line?: number;
  /** Stake in units (1u = bankroll slice); amount remains dollars. */
  units?: number;
}

export interface UserWatchlist {
  id: string;
  user_id: string;
  game_id: string;
  game?: Game;
  created_at: string;
}

export interface Profile {
  id: string;
  email?: string;
  favorite_teams?: string[];
  /** Leagues the user follows — drives the "My leagues" landing scope. */
  preferred_leagues?: League[];
  /**
   * Where the app opens. Together these express the four landing choices:
   * a specific league, my teams, my leagues, or everything.
   */
  default_league?: League | "all";
  default_filter?: GamesFilter;
  kalshi_api_key?: string;
  timezone?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Scoreboard time windows:
 * - previous: last 7 calendar days before yesterday (catch-up slate)
 * - yesterday / today: single local day
 * - upcoming: after today (season slate)
 */
export type DateScope = "previous" | "yesterday" | "today" | "upcoming";
/** `leagues` restricts to `Profile.preferred_leagues`. */
export type GamesFilter = "all" | "teams" | "leagues" | "watching";

export interface FantasyPlayer {
  id: string;
  name: string;
  shortName: string;
  position: string;
  teamAbbreviation: string;
  teamLogo?: string;
  headshot?: string;
  fantasyPoints: number;
  projectedPoints?: number;
  gameStatus: GameStatus;
  gameClock?: string;
  opponentAbbreviation?: string;
  isHome?: boolean;
}

export interface PlayerSeasonStats {
  gamesPlayed: number;
  /**
   * Display-ready key metrics, e.g. { label: "PPG", value: "27.4" }.
   * Prefer RankedMetric so season averages can show positional rank / tone.
   */
  metrics: RankedMetric[];
}

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  position: string;
  league: League;
  teamId: string;
  teamAbbr: string;
  teamLogo?: string;
  /** Bare hex (no #), same storage shape as Team.color */
  teamColor?: string;
  teamAlternateColor?: string;
  headshot?: string;
  jersey?: string;
  seasonStats: PlayerSeasonStats;
}

export interface PlayerPerformance {
  id: string;
  playerId: string;
  gameId?: string;
  date: string;
  opponentAbbr: string;
  homeAway: "home" | "away";
  teamScore: number;
  oppScore: number;
  won: boolean;
  /** Primary line shown on the card, e.g. "28/35, 312 YDS, 3 TD" */
  primaryLine: string;
  stats: Record<string, string | number>;
  tags: string[];
  fantasyPoints?: number;
}

export type SearchType = "players" | "teams" | "games" | "all";

export interface SearchResult {
  players: PlayerProfile[];
  teams: Team[];
  /** Optional — live search may attach upcoming/recent games by name. */
  games?: Game[];
}

/** Season chip for player/team dashboards */
export interface SeasonRef {
  id: string;
  label: string;
}

export interface RankedMetric {
  label: string;
  value: string;
  /** Positional / league rank when known (1 = best) */
  rank?: number;
  /**
   * 0–100 against the ranking pool, where 100 is best.
   * Already accounts for `higherIsBetter`.
   */
  percentile?: number;
  /** Size of the ranking pool (e.g. QBs in the league that season). */
  poolSize?: number;
  /**
   * False when lower is better (INT, turnovers).
   * Defaults to true when omitted.
   */
  higherIsBetter?: boolean;
}

export interface TeamSeasonStats {
  seasonId: string;
  wins: number;
  losses: number;
  ties?: number;
  streak?: string;
  metrics: RankedMetric[];
}

export interface TeamProfile {
  team: Team;
  season: SeasonRef;
  seasons: SeasonRef[];
  seasonStats: TeamSeasonStats;
  /** Most recent first */
  form: Array<"W" | "L" | "T">;
}

export interface TeamPerformance {
  id: string;
  teamId: string;
  gameId?: string;
  date: string;
  opponentAbbr: string;
  homeAway: "home" | "away";
  teamScore: number;
  oppScore: number;
  won: boolean;
  primaryLine: string;
  stats: Record<string, string | number>;
}

export type SplitWindow = "L3" | "L5" | "L10" | "season";
export type SplitContext = "all" | "home" | "away";

export interface StatSplitRow {
  label: string;
  value: string;
}

export interface StatSplit {
  window: SplitWindow;
  context: SplitContext;
  games: number;
  rows: StatSplitRow[];
}

export interface PlayerSplits {
  playerId: string;
  splits: StatSplit[];
}

/* -------------------------------------------------------------------------- */
/* League benchmarks                                                          */
/* -------------------------------------------------------------------------- */

/**
 * One stat, measured against the rest of the league.
 *
 * A raw number is unreadable on its own — "24.0 points per game" says nothing
 * about whether that's good. Carrying the league average and a percentile turns
 * every row into an answer instead of a lookup.
 */
export type MetricGroup = "offense" | "defense";

export interface BenchmarkedMetric {
  key: string;
  label: string;
  /** Dense header for the compact grid, e.g. "OPYDS". */
  short: string;
  group: MetricGroup;
  /** Numeric value, used for positioning. */
  value: number;
  /** Formatted value, used for display. */
  display: string;
  leagueAverage: number;
  leagueAverageDisplay: string;
  /**
   * 0-100 against the league, where 100 is best. Already accounts for
   * `higherIsBetter`, so bar length is directly comparable across metrics with
   * completely different units.
   */
  percentile: number;
  /** 1 = best in league. */
  rank: number;
  teamsInLeague: number;
  /**
   * False for metrics where lower is better (points allowed, turnovers).
   * Without this a stingy defence renders as a weakness.
   */
  higherIsBetter: boolean;
}

export interface TeamBenchmarkSplit {
  window: SplitWindow;
  /** Games actually included — a team may have played fewer than the window. */
  games: number;
  metrics: BenchmarkedMetric[];
}

/* -------------------------------------------------------------------------- */
/* Player averages                                                            */
/* -------------------------------------------------------------------------- */

export interface PlayerAverageRow {
  playerId: string;
  name: string;
  shortName: string;
  position: string;
  jersey?: string;
  gamesPlayed: number;
  /** Aligned to the group's `columns`. */
  values: string[];
}

/**
 * Per-game averages for one position group, e.g. Passing or Receiving.
 *
 * Grouped rather than one flat table because a QB and a receiver share almost
 * no columns; a single table would be mostly empty cells.
 */
export interface PlayerAverageGroup {
  group: string;
  columns: string[];
  /** Longer names for the column headers, surfaced as tooltips. */
  columnLabels: string[];
  rows: PlayerAverageRow[];
}

export interface FantasyWeekPoint {
  week: number;
  label: string;
  points: number;
  projected?: number;
}

export interface FantasySeasonSummary {
  playerId: string;
  seasonId: string;
  totalPoints: number;
  avgPoints: number;
  gamesPlayed: number;
  weekly: FantasyWeekPoint[];
  onRoster: boolean;
}

export interface PlayerCareerSeason {
  season: SeasonRef;
  teamAbbr: string;
  gamesPlayed: number;
  metrics: RankedMetric[];
}

export interface CompareSide {
  id: string;
  kind: "player" | "team";
  name: string;
  subtitle: string;
  logo?: string;
  metrics: RankedMetric[];
}

/* -------------------------------------------------------------------------- */
/* Pro layer — matchup, usage, injury, markets, journal                       */
/* -------------------------------------------------------------------------- */

export type InjuryStatus =
  | "healthy"
  | "probable"
  | "questionable"
  | "doubtful"
  | "out"
  | "IR";

export interface PlayerInjury {
  status: InjuryStatus;
  detail?: string;
  /** Short practice / report note, e.g. "Limited Wed". */
  practiceNote?: string;
  updatedAt: string;
}

/**
 * Opportunity metrics — counting stats without usage lie.
 * Rates are 0–100 unless noted.
 */
export interface PlayerUsage {
  gamesSampled: number;
  snapPct?: number;
  routePct?: number;
  targetShare?: number;
  carryShare?: number;
  redZoneTargets?: number;
  redZoneCarries?: number;
  timeOfPossShare?: number;
  /** Basketball usage rate. */
  usageRate?: number;
  /** Rank among position for primary usage metric (1 = highest). */
  usageRank?: number;
  usagePool?: number;
}

export interface SituationSplitRow {
  label: string;
  value: string;
  /** Optional sublabel, e.g. "8 GP". */
  detail?: string;
}

/** Betting-relevant situation splits (vs top defenses, favorite, etc.). */
export interface PlayerSituationSplits {
  playerId: string;
  rows: SituationSplitRow[];
  sampleNote: string;
  updatedAt: string;
}

export interface PlayerTrendFlag {
  kind: "hot" | "cold" | "regression" | "breakout";
  label: string;
  detail: string;
}

export interface PlayerTrends {
  playerId: string;
  /** L5 average vs season average residual for primary rate stat. */
  l5VsSeason: { label: string; l5: string; season: string; delta: string };
  expectedFpts?: number;
  actualFpts?: number;
  flags: PlayerTrendFlag[];
  sampleNote: string;
}

/**
 * Next (or current) opponent context for a player — the question both nerds
 * and bettors open a player page to answer.
 */
export interface NextMatchup {
  gameId?: string;
  opponentAbbr: string;
  opponentLogo?: string;
  homeAway: "home" | "away";
  scheduledDate?: string;
  status?: GameStatus;
  /** Upcoming slate vs last completed game used as fallback context. */
  context: "next" | "last";
  /** e.g. "Pass D vs QB". */
  defenseLabel: string;
  defenseRank: number;
  defensePool: number;
  /** Points / yards allowed rank context. */
  defenseMetric: string;
  defenseMetricValue: string;
  paceRank?: number;
  impliedTeamTotal?: number;
  gameTotal?: number;
  spread?: number;
  weather?: GameWeather;
  sampleNote: string;
}

export interface DepthChartSlot {
  playerId: string;
  name: string;
  shortName: string;
  jersey?: string;
  depth: number;
  /** Projected snap % if starter. */
  projectedSnapPct?: number;
  injury?: InjuryStatus;
  /** Bump if the player above is out. */
  snapIfStarterOut?: number;
}

export interface DepthChartGroup {
  position: string;
  slots: DepthChartSlot[];
}

export interface TeamInjuryReport {
  teamId: string;
  entries: Array<{
    playerId: string;
    name: string;
    position: string;
    injury: PlayerInjury;
  }>;
  updatedAt: string;
}

export interface OddsPoint {
  /** ISO timestamp. */
  at: string;
  /** Label for axis, e.g. "Open", "1h", "Now". */
  label: string;
  spread?: number;
  total?: number;
  homeMl?: number;
  awayMl?: number;
}

export interface BookQuote {
  book: string;
  homeMl?: number;
  awayMl?: number;
  spread?: number;
  spreadOdds?: number;
  total?: number;
  overOdds?: number;
  underOdds?: number;
  isBestHomeMl?: boolean;
  isBestAwayMl?: boolean;
  isBestSpread?: boolean;
  isBestTotal?: boolean;
}

export interface MarketBoard {
  gameId: string;
  movement: OddsPoint[];
  books: BookQuote[];
  /** Simple model: season offense vs defense → projected total. */
  modelTotal?: number;
  modelSpread?: number;
  public: {
    homeBetPct: number;
    homeMoneyPct: number;
    /** True when money and tickets diverge sharply. */
    sharpLean?: "home" | "away" | "over" | "under";
    source: "implied" | "consensus";
  };
  kalshi?: Array<{
    title: string;
    yesCents: number;
    volume?: number;
  }>;
  sampleNote: string;
  updatedAt: string;
}

export interface PlayEvent {
  id: string;
  quarter: string;
  clock?: string;
  teamAbbr: string;
  summary: string;
  /** Scoring play flag. */
  isScore?: boolean;
  homeScore?: number;
  awayScore?: number;
}

export interface H2HMeeting {
  date: string;
  homeAbbr: string;
  awayAbbr: string;
  homeScore: number;
  awayScore: number;
  spreadClose?: number;
  totalClose?: number;
  /** Did home cover? */
  homeCovered?: boolean;
  wentOver?: boolean;
}

export interface H2HSeries {
  homeAbbr: string;
  awayAbbr: string;
  meetings: H2HMeeting[];
  homeWins: number;
  awayWins: number;
  homeAts?: string;
  overUnder?: string;
  sampleNote: string;
}

export interface KeyMatchupRow {
  label: string;
  leftName: string;
  leftValue: string;
  rightName: string;
  rightValue: string;
  edge?: "left" | "right" | "even";
}

export interface GameProContext {
  gameId: string;
  markets: MarketBoard;
  playByPlay: PlayEvent[];
  h2h: H2HSeries;
  keyMatchups: KeyMatchupRow[];
  sampleNote: string;
  /** Used for cache/polling — PBP presence is not a live signal. */
  gameStatus?: Game["status"];
}

export interface BetJournalStats {
  totalBets: number;
  pending: number;
  graded: number;
  wins: number;
  losses: number;
  pushes: number;
  winPct: number;
  /** Dollar P/L. */
  netProfit: number;
  /** Risked dollars on graded bets. */
  totalRisked: number;
  roiPct: number;
  unitsNet: number;
  /** Average close-line value in points (spreads/totals) or cents (ML). */
  avgClv: number;
  byType: Array<{
    betType: string;
    bets: number;
    net: number;
    roiPct: number;
  }>;
  byLeague: Array<{
    league: string;
    bets: number;
    net: number;
    roiPct: number;
  }>;
}

/** Live cover / settle-if-now for a pending ticket mid-game. */
export interface LiveTicketState {
  /** -1 lost-if-now, 0 push-ish / too early, 1 winning-if-now */
  coverIfNow: -1 | 0 | 1;
  label: string;
  detail: string;
  /** 0–100 rough probability the bet cashes, when estimable. */
  cashProbability?: number;
  currentMargin?: number;
}

export interface DataProvenance {
  source: string;
  updatedAt: string;
  sampleNote: string;
}

export interface PlayerProBundle {
  playerId: string;
  injury: PlayerInjury;
  usage: PlayerUsage;
  matchup: NextMatchup | null;
  trends: PlayerTrends;
  situationSplits: PlayerSituationSplits;
  advanced: RankedMetric[];
  provenance: DataProvenance;
}

export interface TeamProBundle {
  teamId: string;
  depthChart: DepthChartGroup[];
  injuries: TeamInjuryReport;
  advanced: RankedMetric[];
  provenance: DataProvenance;
}

// API Response types
export interface GamesResponse {
  games: Game[];
  userBets?: UserBet[];
  watchlist?: string[];
}

// Game detail (UI) types
export interface GameSituation {
  downDistanceText?: string;
  possessionText?: string;
  /**
   * Football-only: 0..100, where 0 is the away endzone and 100 is the home endzone.
   * For example, "HOME 20" becomes 80.
   */
  yardLine?: number;
  possessionTeamSide?: "home" | "away";
}

export type GameCompareStatKind =
  | "number"
  | "percent"
  | "time"
  | "ratio"
  | "text";

export interface GameCompareStatRow {
  key: string;
  label: string;
  leftDisplay: string;
  rightDisplay: string;
  leftValue?: number;
  rightValue?: number;
  kind: GameCompareStatKind;
}

// Player statistics types (from ESPN boxscore.players)
export interface PlayerStatAthlete {
  id: string;
  displayName: string;
  shortName: string;
  headshot?: string;
  position: string;
  jersey?: string;
}

export interface PlayerStatLine {
  athlete: PlayerStatAthlete;
  stats: string[];
}

export interface PlayerStatCategory {
  name: string;
  displayName: string;
  labels: string[];
  descriptions?: string[];
  athletes: PlayerStatLine[];
  totals?: string[];
}

export interface TeamPlayerStats {
  teamId: string;
  teamAbbreviation: string;
  teamName: string;
  teamLogo?: string;
  teamColor?: string;
  homeAway: "home" | "away";
  categories: PlayerStatCategory[];
}

export interface GameDetailResponse {
  gameId: string;
  league: League;
  header: {
    status: GameStatus;
    period?: string;
    clock?: string;
    possession?: "home" | "away";
    situation?: GameSituation;
  };
  compareStats: GameCompareStatRow[];
  playerStats?: TeamPlayerStats[];
  statsAvailable: boolean;
  fetchedAt: string;
}

export interface BetsResponse {
  bets: UserBet[];
}

export interface KalshiMarketsResponse {
  markets: KalshiMarket[];
}

// ESPN API types
export interface ESPNGame {
  id: string;
  date: string;
  name: string;
  shortName: string;
  week?: {
    number: number;
  };
  season?: {
    year: number;
    type: number;
  };
  competitions: Array<{
    id: string;
    date: string;
    attendance?: number;
    venue?: {
      fullName: string;
      indoor?: boolean;
      address: {
        city: string;
        state?: string;
      };
    };
    broadcasts?: Array<{
      names: string[];
    }>;
    geoBroadcasts?: Array<{
      media?: { shortName?: string };
    }>;
    weather?: Record<string, unknown>;
    status: {
      type: {
        id: string;
        name: string;
        state: string;
        completed: boolean;
      };
      period: number;
      displayClock: string;
    };
    competitors: Array<{
      id: string;
      homeAway: "home" | "away";
      team: {
        id: string;
        abbreviation: string;
        displayName: string;
        shortDisplayName: string;
        logo: string;
        color: string;
        alternateColor?: string;
      };
      score: string;
      /** Current scoreboard shape */
      records?: Array<{
        name?: string;
        abbreviation?: string;
        type?: string;
        summary: string;
      }>;
      /** Legacy shape */
      record?: Array<{
        summary: string;
      }>;
    }>;
    situation?: {
      possession: string;
      downDistanceText?: string;
      down?: number;
      distance?: number;
      yardLine?: number;
    };
    odds?: Array<{
      details: string;
      overUnder?: number;
      spread?: number;
      homeTeamOdds?: {
        moneyLine?: number;
        favorite?: boolean;
      };
      awayTeamOdds?: {
        moneyLine?: number;
        favorite?: boolean;
      };
      moneyline?: {
        home?: { close?: { odds?: string } };
        away?: { close?: { odds?: string } };
      };
      pointSpread?: {
        home?: { close?: { line?: string; odds?: string } };
      };
      total?: {
        over?: { close?: { line?: string; odds?: string } };
      };
    }>;
  }>;
}

export interface ESPNScoreboard {
  leagues: Array<{
    season: {
      year: number;
      type: number;
    };
  }>;
  events: ESPNGame[];
}

// Favorite team badge types
export interface DateTeamInfo {
  id: string;
  logoUrl: string;
  abbreviation: string;
}

// NFL-specific types
export type NFLGameType =
  | "regular"
  | "mnf"
  | "tnf"
  | "wild_card"
  | "divisional"
  | "conference"
  | "super_bowl";

export interface NFLDateMetadata {
  date: string;
  week: number;
  seasonType: number; // 1=preseason, 2=regular, 3=postseason
  gameType: NFLGameType;
}
