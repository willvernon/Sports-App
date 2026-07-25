import { LEAGUES } from "../leagues";
import type {
  BoxScoreTeam,
  Competitor,
  EventLeader,
  EventState,
  EventStatus,
  FieldEntry,
  FieldEvent,
  HeadToHeadGame,
  LeagueId,
  MatchEvent,
  NewsItem,
  PlayItem,
  PlayerBoxGroup,
  PlayerRef,
  SportEvent,
  StatGroup,
  StatLine,
  TeamRef,
} from "../types";
import { arr, bool, dig, num, obj, str } from "./client";

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

function normalizeState(raw: string): EventState {
  switch (raw) {
    case "in":
      return "live";
    case "post":
      return "final";
    case "postponed":
    case "canceled":
      return "postponed";
    default:
      return "pre";
  }
}

export function normalizeStatus(rawStatus: unknown, date: string): EventStatus {
  const status = obj(rawStatus);
  const type = obj(status.type);
  const rawState = str(type.state, "pre");
  const state =
    bool(type.completed) && rawState !== "in" ? "final" : normalizeState(rawState);

  return {
    state,
    detail: str(type.detail) || str(type.description) || "",
    shortDetail: str(type.shortDetail) || str(type.description) || "",
    period: num(status.period),
    clock: str(status.displayClock) || undefined,
    startsAt: date,
  };
}

/* -------------------------------------------------------------------------- */
/* Teams                                                                      */
/* -------------------------------------------------------------------------- */

function pickLogo(team: Record<string, unknown>): string | undefined {
  const direct = str(team.logo);
  if (direct) return direct;
  const logos = arr(team.logos);
  for (const entry of logos) {
    const href = str(obj(entry).href);
    if (href) return href;
  }
  return undefined;
}

export function normalizeTeam(rawTeam: unknown, league: LeagueId): TeamRef {
  const team = obj(rawTeam);
  const name = str(team.name) || str(team.shortDisplayName) || str(team.displayName);
  return {
    id: str(team.id),
    league,
    name: name || "TBD",
    location: str(team.location),
    abbreviation: str(team.abbreviation) || str(team.shortDisplayName).slice(0, 4) || "—",
    displayName: str(team.displayName) || name || "TBD",
    logo: pickLogo(team),
    color: team.color ? `#${str(team.color).replace("#", "")}` : undefined,
    altColor: team.alternateColor ? `#${str(team.alternateColor).replace("#", "")}` : undefined,
  };
}

function normalizeCompetitor(rawCompetitor: unknown, league: LeagueId): Competitor {
  const competitor = obj(rawCompetitor);
  const team = normalizeTeam(competitor.team, league);

  // Records arrive as an array of {type, summary}; "total" is the overall record.
  const records = arr(competitor.records);
  const overall =
    records.find((r) => str(obj(r).type) === "total") ??
    records.find((r) => str(obj(r).name) === "overall") ??
    records[0];
  const record = str(obj(overall).summary) || undefined;

  const rank = num(dig(competitor, "curatedRank.current"));

  return {
    team: {
      ...team,
      record,
      // ESPN uses 99 to mean "unranked".
      rank: rank !== undefined && rank > 0 && rank < 99 ? rank : undefined,
    },
    homeAway: str(competitor.homeAway) === "home" ? "home" : "away",
    score: num(competitor.score),
    lineScores: arr(competitor.linescores)
      .map((line) => num(obj(line).value))
      .filter((value): value is number => value !== undefined),
    winner: bool(competitor.winner),
  };
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

function normalizeBroadcasts(competition: Record<string, unknown>) {
  const out: { network: string }[] = [];
  for (const entry of arr(competition.broadcasts)) {
    for (const name of arr(obj(entry).names)) {
      const network = str(name);
      if (network && !out.some((b) => b.network === network)) out.push({ network });
    }
  }
  // Golf and soccer sometimes use `geoBroadcasts` instead.
  for (const entry of arr(competition.geoBroadcasts)) {
    const network = str(dig(entry, "media.shortName"));
    if (network && !out.some((b) => b.network === network)) out.push({ network });
  }
  return out;
}

function seasonPhase(rawEvent: Record<string, unknown>): string | undefined {
  const week = num(dig(rawEvent, "week.number"));
  if (week !== undefined) return `Week ${week}`;
  const note = str(dig(rawEvent, "competitions.0.notes.0.headline"));
  return note || undefined;
}

/** Golf: competitors are athletes on a leaderboard, not two teams. */
function normalizeFieldEntry(rawCompetitor: unknown): FieldEntry {
  const competitor = obj(rawCompetitor);
  const athlete = obj(competitor.athlete);
  const status = obj(competitor.status);

  return {
    id: str(competitor.id) || str(athlete.id),
    athleteId: str(athlete.id) || undefined,
    name: str(athlete.displayName) || str(athlete.shortName) || "—",
    headshot: str(dig(athlete, "headshot.href")) || undefined,
    country: str(dig(athlete, "flag.alt")) || undefined,
    score: str(competitor.score) || str(dig(competitor, "statistics.0.displayValue")) || "E",
    position: str(dig(status, "position.displayName")) || str(competitor.order) || "—",
    thru: str(status.displayThru) || str(status.thru) || undefined,
    today: str(competitor.today) || undefined,
    earnings: str(competitor.earnings) || undefined,
  };
}

export function normalizeEvent(rawEvent: unknown, league: LeagueId): SportEvent | null {
  const event = obj(rawEvent);
  const id = str(event.id);
  if (!id) return null;

  const competition = obj(arr(event.competitions)[0]);
  const date = str(event.date) || str(competition.date);
  const status = normalizeStatus(competition.status ?? event.status, date);
  const config = LEAGUES[league];

  const base = {
    id,
    league,
    name: str(event.name) || str(event.shortName),
    shortName: str(event.shortName) || str(event.name),
    status,
    broadcasts: normalizeBroadcasts(competition),
    venue: {
      name: str(dig(competition, "venue.fullName")) || undefined,
      city: str(dig(competition, "venue.address.city")) || undefined,
      state: str(dig(competition, "venue.address.state")) || undefined,
    },
    seasonPhase: seasonPhase(event),
  };

  if (config.shape === "field") {
    const competitors = arr(competition.competitors);
    const field: FieldEvent = {
      ...base,
      shape: "field",
      leaderboard: competitors.map(normalizeFieldEntry).slice(0, 10),
      courseName:
        str(dig(competition, "course.name")) ||
        str(dig(competition, "courses.0.name")) ||
        undefined,
      purse: num(competition.purse) ? `$${(num(competition.purse)! / 1e6).toFixed(1)}M` : undefined,
    };
    return field;
  }

  const rawCompetitors = arr(competition.competitors);
  const competitors = rawCompetitors.map((c) => normalizeCompetitor(c, league));
  if (competitors.length < 2) return null;

  // The scoreboard hangs leaders off each competitor; normalising them here
  // means feed cards get top performers without a per-game summary request.
  const leaders = normalizeLeaders(
    rawCompetitors.filter((c) => arr(obj(c).leaders).length),
    league,
  );

  const match: MatchEvent = {
    ...base,
    leaders: leaders.length ? leaders : undefined,
    shape: "match",
    competitors,
    situation: str(dig(competition, "situation.downDistanceText")) || undefined,
    lastPlay: str(dig(competition, "situation.lastPlay.text")) || undefined,
  };
  return match;
}

export function normalizeScoreboard(payload: unknown, league: LeagueId): SportEvent[] {
  return arr(obj(payload).events)
    .map((event) => normalizeEvent(event, league))
    .filter((event): event is SportEvent => event !== null);
}

/* -------------------------------------------------------------------------- */
/* Leaders                                                                    */
/* -------------------------------------------------------------------------- */

export function normalizeLeaders(rawLeaderGroups: unknown, league: LeagueId): EventLeader[] {
  const out: EventLeader[] = [];

  for (const group of arr(rawLeaderGroups)) {
    const groupObj = obj(group);
    // Scoreboard nests leaders under a competitor; summary nests under a team.
    const teamId = str(dig(groupObj, "team.id"));
    const categories = arr(groupObj.leaders).length ? arr(groupObj.leaders) : [groupObj];

    for (const category of categories) {
      const categoryObj = obj(category);
      const entries = arr(categoryObj.leaders);
      const top = obj(entries[0]);
      const athlete = obj(top.athlete);
      if (!athlete.id) continue;

      out.push({
        category: str(categoryObj.name),
        displayName: str(categoryObj.displayName) || str(categoryObj.shortDisplayName),
        statLine: str(top.displayValue),
        player: {
          id: str(athlete.id),
          league,
          name: str(athlete.displayName) || str(athlete.fullName),
          shortName: str(athlete.shortName) || undefined,
          headshot: str(dig(athlete, "headshot.href")) || undefined,
          position: str(dig(athlete, "position.abbreviation")) || undefined,
          jersey: str(athlete.jersey) || undefined,
          teamId: teamId || str(dig(athlete, "team.id")) || undefined,
        },
      });
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Box score                                                                  */
/* -------------------------------------------------------------------------- */

export function normalizeTeamBox(payload: unknown, league: LeagueId): BoxScoreTeam[] {
  return arr(dig(payload, "boxscore.teams")).map((entry) => {
    const teamEntry = obj(entry);
    const stats: StatLine[] = arr(teamEntry.statistics).map((stat) => {
      const statObj = obj(stat);
      return {
        label: str(statObj.label) || str(statObj.name),
        abbreviation: str(statObj.abbreviation) || undefined,
        value: str(statObj.displayValue, "—"),
      };
    });

    return {
      team: normalizeTeam(teamEntry.team, league),
      groups: stats.length ? [{ name: "Team stats", stats }] : [],
    };
  });
}

export function normalizePlayerBox(payload: unknown, league: LeagueId): PlayerBoxGroup[] {
  const out: PlayerBoxGroup[] = [];

  for (const teamEntry of arr(dig(payload, "boxscore.players"))) {
    const teamObj = obj(teamEntry);
    const teamId = str(dig(teamObj, "team.id"));

    for (const statGroup of arr(teamObj.statistics)) {
      const groupObj = obj(statGroup);
      const columns = arr(groupObj.labels).map((label) => str(label));
      const rows = arr(groupObj.athletes)
        .map((athleteEntry) => {
          const athleteObj = obj(athleteEntry);
          const athlete = obj(athleteObj.athlete);
          if (!athlete.id) return null;

          const player: PlayerRef = {
            id: str(athlete.id),
            league,
            name: str(athlete.displayName) || str(athlete.shortName),
            shortName: str(athlete.shortName) || undefined,
            headshot: str(dig(athlete, "headshot.href")) || undefined,
            position: str(dig(athlete, "position.abbreviation")) || undefined,
            jersey: str(athlete.jersey) || undefined,
            teamId: teamId || undefined,
          };

          return { player, values: arr(athleteObj.stats).map((s) => str(s, "—")) };
        })
        .filter((row): row is { player: PlayerRef; values: string[] } => row !== null);

      if (rows.length) {
        out.push({
          teamId,
          name: str(groupObj.name) || str(groupObj.text) || "Stats",
          columns,
          rows,
        });
      }
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Plays                                                                      */
/* -------------------------------------------------------------------------- */

export function normalizePlays(payload: unknown): PlayItem[] {
  const plays = arr(obj(payload).plays);

  return plays
    .map((rawPlay): PlayItem | null => {
      const play = obj(rawPlay);
      const text = str(play.text);
      if (!text) return null;

      const home = num(play.homeScore);
      const away = num(play.awayScore);

      return {
        id: str(play.id) || text.slice(0, 24),
        period: num(dig(play, "period.number")),
        clock: str(dig(play, "clock.displayValue")) || undefined,
        text,
        scoringPlay: bool(play.scoringPlay),
        teamId: str(dig(play, "team.id")) || undefined,
        scoreAfter: home !== undefined && away !== undefined ? `${away}-${home}` : undefined,
      };
    })
    .filter((play): play is PlayItem => play !== null)
    .reverse(); // Newest first — that's what you want on a live game.
}

/* -------------------------------------------------------------------------- */
/* News                                                                       */
/* -------------------------------------------------------------------------- */

export function normalizeNews(payload: unknown, league?: LeagueId): NewsItem[] {
  return arr(obj(payload).articles)
    .map((rawArticle): NewsItem | null => {
      const article = obj(rawArticle);
      const headline = str(article.headline) || str(article.title);
      if (!headline) return null;

      const image =
        str(dig(article, "images.0.url")) || str(dig(article, "images.0.href")) || undefined;
      const url =
        str(dig(article, "links.web.href")) ||
        str(dig(article, "links.mobile.href")) ||
        str(article.link);

      return {
        id: str(article.id) || headline.slice(0, 40),
        headline,
        description: str(article.description) || undefined,
        published: str(article.published) || str(article.lastModified) || new Date().toISOString(),
        image,
        url: url || "#",
        source: "ESPN",
        league,
      };
    })
    .filter((item): item is NewsItem => item !== null);
}

/* -------------------------------------------------------------------------- */
/* Misc summary sections                                                      */
/* -------------------------------------------------------------------------- */

export function normalizeInjuries(payload: unknown) {
  const out: { teamId: string; player: string; status: string; detail?: string }[] = [];

  for (const teamEntry of arr(obj(payload).injuries)) {
    const teamObj = obj(teamEntry);
    const teamId = str(dig(teamObj, "team.id"));

    for (const injuryEntry of arr(teamObj.injuries)) {
      const injury = obj(injuryEntry);
      const player = str(dig(injury, "athlete.displayName"));
      if (!player) continue;
      out.push({
        teamId,
        player,
        status: str(injury.status, "Unknown"),
        detail: str(dig(injury, "details.type")) || str(injury.longComment) || undefined,
      });
    }
  }

  return out;
}

export function normalizeHeadToHead(payload: unknown, league: LeagueId): HeadToHeadGame[] {
  const events = arr(dig(payload, "seasonseries.0.events"));
  const source = events.length ? events : arr(obj(payload).headToHeadGames);

  return source
    .map((rawGame): HeadToHeadGame | null => {
      const game = obj(rawGame);
      const id = str(game.id);
      if (!id) return null;
      return {
        id,
        date: str(game.date),
        summary: str(game.shortName) || str(game.name) || str(game.summary),
        league,
      };
    })
    .filter((game): game is HeadToHeadGame => game !== null);
}

/**
 * ESPN's `boxscore.teams[].statistics` is the most reliable place to build a
 * home-vs-away comparison table from, since both sides share stat labels.
 */
export function normalizeComparison(teamBox: BoxScoreTeam[]) {
  if (teamBox.length < 2) return [];
  const [away, home] = teamBox;
  const awayStats = away.groups[0]?.stats ?? [];
  const homeStats = home.groups[0]?.stats ?? [];

  return awayStats
    .map((stat) => {
      const match = homeStats.find((s) => s.label === stat.label);
      if (!match) return null;
      return { label: stat.label, away: stat.value, home: match.value };
    })
    .filter((row): row is { label: string; away: string; home: string } => row !== null);
}

export function normalizeStatGroups(payload: unknown): StatGroup[] {
  const categories = arr(dig(payload, "splits.categories")).length
    ? arr(dig(payload, "splits.categories"))
    : arr(dig(payload, "categories"));

  return categories
    .map((rawCategory) => {
      const category = obj(rawCategory);
      const names = arr(category.names).map((n) => str(n));
      const displayNames = arr(category.displayNames).map((n) => str(n));
      const values = arr(category.displayValues).map((v) => str(v));

      const stats: StatLine[] = arr(category.stats).length
        ? arr(category.stats).map((rawStat) => {
            const stat = obj(rawStat);
            return {
              label: str(stat.displayName) || str(stat.name),
              abbreviation: str(stat.abbreviation) || undefined,
              value: str(stat.displayValue, "—"),
              rank: num(stat.rank),
            };
          })
        : names.map((name, index) => ({
            label: displayNames[index] || name,
            abbreviation: name,
            value: values[index] ?? "—",
          }));

      if (!stats.length) return null;
      return { name: str(category.displayName) || str(category.name) || "Stats", stats };
    })
    .filter((group): group is StatGroup => group !== null);
}
