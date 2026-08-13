/**
 * Normalized domain model.
 *
 * Everything the UI renders goes through these types, never through raw ESPN
 * payloads. That keeps the components league-agnostic: a golf tournament and an
 * NFL game are both `SportEvent`s, so the same feed, the same favourite button
 * and the same video rail work for both.
 */

export type LeagueId =
  | "nfl"
  | "nba"
  | "wnba"
  | "mlb"
  | "nhl"
  | "ncaaf"
  | "ncaab"
  | "pga"
  | "epl"
  | "ucl"
  | "mls";

export type SportKind = "football" | "basketball" | "baseball" | "hockey" | "golf" | "soccer";

/** How an event is scored, which decides which components can render it. */
export type EventShape = "match" | "field";

export interface LeagueConfig {
  id: LeagueId;
  /** Short label for chips and tab bars. */
  label: string;
  /** Full name for headers and search results. */
  name: string;
  sport: SportKind;
  shape: EventShape;
  /** ESPN path segment pair, e.g. `football/nfl`. */
  espnPath: string;
  /** Sport key used by The Odds API, when that league is covered there. */
  oddsKey?: string;
  /** Accent colour used for chips, live dots and league rails. */
  accent: string;
  /** Terms appended to video searches to keep results on-topic. */
  videoTerms: string[];
  /** Whether this league's games carry a point spread (golf/soccer differ). */
  hasSpread: boolean;
  /** Label for the primary scoring period, e.g. "Q" or "Inning". */
  periodLabel: string;
  regularPeriods: number;
}

export type EventState = "pre" | "live" | "final" | "postponed";

export interface TeamRef {
  id: string;
  league: LeagueId;
  /** "Chiefs" */
  name: string;
  /** "Kansas City" */
  location: string;
  /** "KC" */
  abbreviation: string;
  displayName: string;
  logo?: string;
  color?: string;
  altColor?: string;
  record?: string;
  rank?: number;
}

export interface Competitor {
  team: TeamRef;
  homeAway: "home" | "away";
  score?: number;
  /** Per-period scores, e.g. quarters or innings. */
  lineScores?: number[];
  winner?: boolean;
}

export interface EventStatus {
  state: EventState;
  /** "Q3 4:21", "Final/OT", "Sun 1:00 PM" */
  detail: string;
  shortDetail: string;
  period?: number;
  clock?: string;
  /** ISO 8601 kickoff time. */
  startsAt: string;
}

export interface Broadcast {
  network: string;
}

export interface Venue {
  name?: string;
  city?: string;
  state?: string;
}

/** A leaderboard row for `shape: "field"` events (golf). */
export interface FieldEntry {
  id: string;
  athleteId?: string;
  name: string;
  headshot?: string;
  country?: string;
  /** "-12", "E", "+3" */
  score: string;
  position: string;
  /** "F", "14", "-" */
  thru?: string;
  /** Today's relative score. */
  today?: string;
  earnings?: string;
}

interface EventBase {
  id: string;
  league: LeagueId;
  name: string;
  shortName: string;
  status: EventStatus;
  broadcasts: Broadcast[];
  venue?: Venue;
  /** Human-readable week/round, e.g. "Week 4" or "Round 2". */
  seasonPhase?: string;
  /**
   * Top performers, when the source provides them alongside the scoreboard.
   * Carrying these on the event lets feed cards show leaders without a second
   * request per game.
   */
  leaders?: EventLeader[];
}

export interface MatchEvent extends EventBase {
  shape: "match";
  competitors: Competitor[];
  /** ESPN's one-line win-probability / situation blurb when live. */
  situation?: string;
  lastPlay?: string;
}

export interface FieldEvent extends EventBase {
  shape: "field";
  /** Top of the leaderboard; full field lives on the detail page. */
  leaderboard: FieldEntry[];
  purse?: string;
  courseName?: string;
}

export type SportEvent = MatchEvent | FieldEvent;

export function isMatch(event: SportEvent): event is MatchEvent {
  return event.shape === "match";
}

export function isField(event: SportEvent): event is FieldEvent {
  return event.shape === "field";
}

/* -------------------------------------------------------------------------- */
/* Odds                                                                       */
/* -------------------------------------------------------------------------- */

export interface MoneylinePrice {
  home?: number;
  away?: number;
  draw?: number;
}

export interface SpreadPrice {
  /** Handicap applied to the home side, e.g. -3.5. */
  homeLine?: number;
  homePrice?: number;
  awayLine?: number;
  awayPrice?: number;
}

export interface TotalPrice {
  points?: number;
  overPrice?: number;
  underPrice?: number;
}

export interface OddsLine {
  eventId: string;
  league: LeagueId;
  book: string;
  bookLabel: string;
  moneyline?: MoneylinePrice;
  spread?: SpreadPrice;
  total?: TotalPrice;
  /** Implied home win probability 0..1, derived from the moneyline. */
  homeWinProbability?: number;
  updatedAt: string;
  /** True when these numbers came from the mock provider, not a real book. */
  simulated: boolean;
}

/* -------------------------------------------------------------------------- */
/* News + video                                                               */
/* -------------------------------------------------------------------------- */

export interface NewsItem {
  id: string;
  headline: string;
  description?: string;
  published: string;
  image?: string;
  url: string;
  source: string;
  league?: LeagueId;
}

/** Shows the user explicitly asked to be able to filter down to. */
export type VideoChannelId = "mcafee" | "espn" | "barstool" | "other";

export type VideoScope = "game" | "team";

export interface VideoItem {
  id: string;
  title: string;
  channelId: VideoChannelId;
  channelTitle: string;
  thumbnail: string;
  published: string;
  duration?: string;
  views?: number;
  url: string;
  scope: VideoScope;
  simulated: boolean;
}

/* -------------------------------------------------------------------------- */
/* People + stats                                                             */
/* -------------------------------------------------------------------------- */

export interface PlayerRef {
  id: string;
  league: LeagueId;
  name: string;
  shortName?: string;
  headshot?: string;
  position?: string;
  jersey?: string;
  teamId?: string;
  teamName?: string;
  teamLogo?: string;
}

export interface StatLine {
  label: string;
  /** Abbreviation used in dense tables. */
  abbreviation?: string;
  value: string;
  /** Optional rank within the league for this stat. */
  rank?: number;
}

export interface StatGroup {
  name: string;
  stats: StatLine[];
}

/** "Leaders" strip shown on game cards — passing/rushing/points etc. */
export interface EventLeader {
  category: string;
  displayName: string;
  player: PlayerRef;
  statLine: string;
}

export interface BoxScoreTeam {
  team: TeamRef;
  groups: StatGroup[];
}

export interface PlayerBoxRow {
  player: PlayerRef;
  values: string[];
}

export interface PlayerBoxGroup {
  teamId: string;
  name: string;
  columns: string[];
  rows: PlayerBoxRow[];
}

export interface PlayItem {
  id: string;
  period?: number;
  clock?: string;
  text: string;
  scoringPlay: boolean;
  teamId?: string;
  /** Score after the play, e.g. "21-17". */
  scoreAfter?: string;
}

export interface HeadToHeadGame {
  id: string;
  date: string;
  summary: string;
  league: LeagueId;
}

/** Everything the game detail screen needs, in one payload. */
export interface GameDetail {
  event: SportEvent;
  odds?: OddsLine;
  leaders: EventLeader[];
  teamBox: BoxScoreTeam[];
  playerBox: PlayerBoxGroup[];
  plays: PlayItem[];
  news: NewsItem[];
  headToHead: HeadToHeadGame[];
  /** Season stat comparison, home vs away. */
  comparison: { label: string; home: string; away: string }[];
  injuries: { teamId: string; player: string; status: string; detail?: string }[];
  /** Full field for golf events. */
  fullLeaderboard?: FieldEntry[];
}

export interface StandingRow {
  team: TeamRef;
  stats: StatLine[];
}

export interface StandingGroup {
  name: string;
  columns: string[];
  rows: StandingRow[];
}

export interface TeamDetail {
  team: TeamRef;
  standing?: string;
  seasonStats: StatGroup[];
  roster: PlayerRef[];
  schedule: SportEvent[];
  news: NewsItem[];
  leaders: EventLeader[];
}

export interface PlayerDetail {
  player: PlayerRef;
  bio: StatLine[];
  seasonStats: StatGroup[];
  gameLog: { opponent: string; date: string; values: string[]; columns: string[] }[];
  news: NewsItem[];
}

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

export type SearchResultType = "player" | "team" | "event";

export interface SearchResult {
  type: SearchResultType;
  id: string;
  league: LeagueId;
  title: string;
  subtitle?: string;
  image?: string;
  href: string;
}

/* -------------------------------------------------------------------------- */
/* Preferences                                                                */
/* -------------------------------------------------------------------------- */

export interface FavoriteTeam {
  league: LeagueId;
  teamId: string;
  displayName: string;
  abbreviation: string;
  logo?: string;
}

/**
 * One-time game watch — keep a matchup on your radar without following either
 * team. Dropped automatically once the game is stale (see watchlist prune).
 */
export interface WatchedGame {
  league: LeagueId;
  eventId: string;
  /** ISO kickoff — used for prune and cross-day grouping. */
  startsAt: string;
  shortName: string;
  /** Snapshot of status.state when last seen; prune uses live slate when available. */
  state?: EventState;
}

export interface Preferences {
  leagues: LeagueId[];
  teams: FavoriteTeam[];
  /** Games starred for one-time tracking (not lasting team follows). */
  watching: WatchedGame[];
  /** Show betting lines inline on feed cards. */
  showOdds: boolean;
  /** Collapse finished games to the bottom of the feed. */
  finalsLast: boolean;
}

/** Marks whether a payload came from the live source or the bundled fixtures. */
export interface DataEnvelope<T> {
  data: T;
  source: "live" | "fixture";
  fetchedAt: string;
  /** Present when live was attempted and failed. */
  degradedReason?: string;
}
