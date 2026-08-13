import { espnDateParam } from "../format";
import { LEAGUES } from "../leagues";
import type {
  DataEnvelope,
  GameDetail,
  LeagueId,
  NewsItem,
  PlayerDetail,
  SearchResult,
  SportEvent,
  StandingGroup,
  StatGroup,
  TeamDetail,
} from "../types";
import { isMatch } from "../types";
import {
  fixtureGameDetail,
  fixtureNews,
  fixturePlayerDetail,
  fixtureScoreboard,
  fixtureSearch,
  fixtureStandings,
  fixtureTeamDetail,
} from "../fixtures/generate";
import {
  arr,
  dataMode,
  dig,
  EspnUnavailableError,
  fetchEspn,
  num,
  obj,
  SITE_API,
  SITE_V2,
  str,
  WEB_API,
} from "./client";
import {
  normalizeComparison,
  normalizeEvent,
  normalizeHeadToHead,
  normalizeInjuries,
  normalizeLeaders,
  normalizeNews,
  normalizePlayerBox,
  normalizePlays,
  normalizeScoreboard,
  normalizeStatGroups,
  normalizeTeam,
  normalizeTeamBox,
} from "./normalize";

/**
 * The public data API. Every function returns a `DataEnvelope` so the UI can
 * tell the user whether they're looking at live ESPN data or the bundled
 * fixtures — never silently pretending mock numbers are real.
 */

function envelope<T>(data: T, source: "live" | "fixture", degradedReason?: string): DataEnvelope<T> {
  return { data, source, fetchedAt: new Date().toISOString(), degradedReason };
}

/**
 * Try live, fall back to fixtures. `mode` decides the policy:
 *   live    — propagate the failure
 *   fixture — never hit the network
 *   auto    — attempt live, quietly degrade
 */
async function resolve<T>(
  live: () => Promise<T>,
  fixture: () => T,
  /** Live returned successfully but had nothing useful — prefer fixtures. */
  isEmpty?: (value: T) => boolean,
): Promise<DataEnvelope<T>> {
  const mode = dataMode();

  if (mode === "fixture") return envelope(fixture(), "fixture");

  try {
    const data = await live();
    if (isEmpty?.(data)) {
      return mode === "live"
        ? envelope(data, "live")
        : envelope(fixture(), "fixture", "ESPN returned no results for this window");
    }
    return envelope(data, "live");
  } catch (error) {
    if (mode === "live") throw error;
    const reason =
      error instanceof EspnUnavailableError ? error.message : "ESPN request failed";
    return envelope(fixture(), "fixture", reason);
  }
}

/** Fixture ids are namespaced, so a detail lookup can skip the network. */
function isFixtureId(id: string): boolean {
  return id.startsWith("fx-");
}

/* -------------------------------------------------------------------------- */
/* Scoreboard + feed                                                          */
/* -------------------------------------------------------------------------- */

export async function getScoreboard(
  league: LeagueId,
  dayOffset = 0,
): Promise<DataEnvelope<SportEvent[]>> {
  const config = LEAGUES[league];
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);

  return resolve(
    async () => {
      const url = `${SITE_API}/${config.espnPath}/scoreboard?dates=${espnDateParam(date)}&limit=100`;
      return normalizeScoreboard(await fetchEspn(url, { revalidate: 20 }), league);
    },
    () => fixtureScoreboard(league, dayOffset),
    (events) => events.length === 0,
  );
}

/**
 * The "All" feed: one merged, chronologically sensible slate across every
 * league the user follows. Leagues are fetched in parallel and a single slow or
 * failing league can't take down the whole feed.
 */
export async function getFeed(
  leagues: LeagueId[],
  dayOffset = 0,
): Promise<DataEnvelope<SportEvent[]>> {
  if (!leagues.length) return envelope([], "live");

  const results = await Promise.all(
    leagues.map(async (league) => {
      try {
        return await getScoreboard(league, dayOffset);
      } catch {
        return envelope(fixtureScoreboard(league, dayOffset), "fixture", "league fetch failed");
      }
    }),
  );

  const events = results.flatMap((result) => result.data);
  const anyFixture = results.some((result) => result.source === "fixture");
  const reason = results.find((result) => result.degradedReason)?.degradedReason;

  return envelope(events, anyFixture ? "fixture" : "live", anyFixture ? reason : undefined);
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Day offsets needed to surface one-time Watching entries across the calendar.
 * Clamped to the same ±14 window DaySwitcher uses.
 */
export function dayOffsetsForWatching(
  watching: { startsAt: string }[],
  now = new Date(),
): number[] {
  const today = startOfLocalDay(now);
  const offsets = new Set<number>([0]);

  for (const entry of watching) {
    const tip = new Date(entry.startsAt);
    if (Number.isNaN(tip.getTime())) continue;
    const offset = Math.round((startOfLocalDay(tip) - today) / 86_400_000);
    if (offset >= -14 && offset <= 14) offsets.add(offset);
  }

  return [...offsets].sort((a, b) => a - b);
}

/**
 * Merged slate across several day offsets — used by the Watching view so a
 * starred Sunday game still shows when you open Watching on Monday.
 */
export async function getFeedWindow(
  leagues: LeagueId[],
  offsets: number[],
): Promise<DataEnvelope<SportEvent[]>> {
  const unique = [...new Set(offsets)].filter((offset) => offset >= -14 && offset <= 14);
  if (!leagues.length || !unique.length) return envelope([], "live");

  const results = await Promise.all(unique.map((offset) => getFeed(leagues, offset)));
  const byId = new Map<string, SportEvent>();

  for (const result of results) {
    for (const event of result.data) {
      const key = `${event.league}:${event.id}`;
      const previous = byId.get(key);
      if (!previous) {
        byId.set(key, event);
        continue;
      }
      // Prefer the richer / more live snapshot when the same game appears twice.
      const rank = (state: SportEvent["status"]["state"]) =>
        state === "live" ? 3 : state === "final" ? 2 : state === "pre" ? 1 : 0;
      if (rank(event.status.state) >= rank(previous.status.state)) byId.set(key, event);
    }
  }

  const anyFixture = results.some((result) => result.source === "fixture");
  const reason = results.find((result) => result.degradedReason)?.degradedReason;

  return envelope(
    Array.from(byId.values()),
    anyFixture ? "fixture" : "live",
    anyFixture ? reason : undefined,
  );
}

/* -------------------------------------------------------------------------- */
/* Game detail                                                                */
/* -------------------------------------------------------------------------- */

export async function getGameDetail(
  league: LeagueId,
  eventId: string,
): Promise<DataEnvelope<GameDetail | null>> {
  if (isFixtureId(eventId)) {
    return envelope(fixtureGameDetail(league, eventId), "fixture", "fixture event id");
  }

  const config = LEAGUES[league];

  return resolve<GameDetail | null>(
    async () => {
      const url = `${SITE_API}/${config.espnPath}/summary?event=${eventId}`;
      const payload = await fetchEspn(url, { revalidate: 20 });

      // The summary endpoint nests the event under `header.competitions`, which
      // has the same shape the scoreboard uses once we graft the id back on.
      const header = obj(dig(payload, "header"));
      const rawEvent = {
        id: str(header.id) || eventId,
        name: str(dig(payload, "header.competitions.0.competitors.0.team.displayName")),
        shortName: str(header.shortName ?? ""),
        date: str(dig(payload, "header.competitions.0.date")),
        competitions: arr(header.competitions),
        week: header.week,
      };

      const event = normalizeEvent(rawEvent, league);
      if (!event) throw new EspnUnavailableError("summary had no usable event", url);

      const teamBox = normalizeTeamBox(payload, league);

      return {
        event,
        leaders: normalizeLeaders(dig(payload, "leaders"), league),
        teamBox,
        playerBox: normalizePlayerBox(payload, league),
        plays: normalizePlays(payload),
        news: normalizeNews(dig(payload, "news"), league),
        headToHead: normalizeHeadToHead(payload, league),
        comparison: normalizeComparison(teamBox),
        injuries: normalizeInjuries(payload),
      } satisfies GameDetail;
    },
    () => fixtureGameDetail(league, eventId),
  );
}

/* -------------------------------------------------------------------------- */
/* News                                                                       */
/* -------------------------------------------------------------------------- */

export async function getNews(league: LeagueId): Promise<DataEnvelope<NewsItem[]>> {
  const config = LEAGUES[league];

  return resolve(
    async () => {
      const url = `${SITE_API}/${config.espnPath}/news?limit=20`;
      return normalizeNews(await fetchEspn(url, { revalidate: 300 }), league);
    },
    () => fixtureNews(league),
    (items) => items.length === 0,
  );
}

/** Merged headlines across the user's leagues, newest first. */
export async function getFeedNews(leagues: LeagueId[]): Promise<DataEnvelope<NewsItem[]>> {
  if (!leagues.length) return envelope([], "live");

  const results = await Promise.all(
    leagues.slice(0, 6).map(async (league) => {
      try {
        return await getNews(league);
      } catch {
        return envelope(fixtureNews(league), "fixture", "news fetch failed");
      }
    }),
  );

  const items = results
    .flatMap((result) => result.data)
    .sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime());

  const anyFixture = results.some((result) => result.source === "fixture");
  return envelope(items, anyFixture ? "fixture" : "live");
}

/* -------------------------------------------------------------------------- */
/* Teams                                                                      */
/* -------------------------------------------------------------------------- */

export async function getTeamDetail(
  league: LeagueId,
  teamId: string,
): Promise<DataEnvelope<TeamDetail | null>> {
  const config = LEAGUES[league];

  return resolve<TeamDetail | null>(
    async () => {
      const [teamPayload, schedulePayload] = await Promise.all([
        fetchEspn(`${SITE_API}/${config.espnPath}/teams/${teamId}`, { revalidate: 600 }),
        fetchEspn(`${SITE_API}/${config.espnPath}/teams/${teamId}/schedule`, {
          revalidate: 600,
        }).catch(() => null),
      ]);

      const rawTeam = obj(dig(teamPayload, "team"));
      const team = normalizeTeam(rawTeam, league);
      if (!team.id) throw new EspnUnavailableError("team payload empty", teamId);

      const record = str(dig(rawTeam, "record.items.0.summary")) || undefined;
      const standingSummary = str(dig(rawTeam, "standingSummary")) || undefined;

      const schedule = arr(obj(schedulePayload).events)
        .map((event) => normalizeEvent(event, league))
        .filter((event): event is SportEvent => event !== null)
        .slice(0, 12);

      const seasonStats: StatGroup[] = normalizeStatGroups(dig(rawTeam, "record"));

      return {
        team: { ...team, record },
        standing: standingSummary,
        seasonStats,
        roster: arr(dig(rawTeam, "athletes")).map((athlete) => {
          const a = obj(athlete);
          return {
            id: str(a.id),
            league,
            name: str(a.displayName) || str(a.fullName),
            position: str(dig(a, "position.abbreviation")) || undefined,
            jersey: str(a.jersey) || undefined,
            headshot: str(dig(a, "headshot.href")) || undefined,
            teamId: team.id,
            teamName: team.displayName,
          };
        }),
        schedule,
        news: normalizeNews(dig(teamPayload, "news"), league),
        leaders: normalizeLeaders(dig(rawTeam, "leaders"), league),
      } satisfies TeamDetail;
    },
    () => fixtureTeamDetail(league, teamId),
  );
}

/* -------------------------------------------------------------------------- */
/* Players                                                                    */
/* -------------------------------------------------------------------------- */

export async function getPlayerDetail(
  league: LeagueId,
  playerId: string,
): Promise<DataEnvelope<PlayerDetail | null>> {
  if (isFixtureId(playerId)) {
    return envelope(fixturePlayerDetail(league, playerId), "fixture", "fixture player id");
  }

  const config = LEAGUES[league];

  return resolve<PlayerDetail | null>(
    async () => {
      const [bioPayload, statsPayload, logPayload] = await Promise.all([
        fetchEspn(`${WEB_API}/sports/${config.espnPath}/athletes/${playerId}`, {
          revalidate: 3600,
        }),
        fetchEspn(`${WEB_API}/sports/${config.espnPath}/athletes/${playerId}/stats`, {
          revalidate: 900,
        }).catch(() => null),
        fetchEspn(`${WEB_API}/sports/${config.espnPath}/athletes/${playerId}/gamelog`, {
          revalidate: 900,
        }).catch(() => null),
      ]);

      const athlete = obj(dig(bioPayload, "athlete"));
      if (!athlete.id) throw new EspnUnavailableError("athlete payload empty", playerId);

      const player = {
        id: str(athlete.id),
        league,
        name: str(athlete.displayName) || str(athlete.fullName),
        shortName: str(athlete.shortName) || undefined,
        headshot: str(dig(athlete, "headshot.href")) || undefined,
        position: str(dig(athlete, "position.abbreviation")) || undefined,
        jersey: str(athlete.jersey) || undefined,
        teamId: str(dig(athlete, "team.id")) || undefined,
        teamName: str(dig(athlete, "team.displayName")) || undefined,
        teamLogo: str(dig(athlete, "team.logos.0.href")) || undefined,
      };

      const bio = [
        { label: "Position", value: str(dig(athlete, "position.displayName"), "—") },
        { label: "Jersey", value: athlete.jersey ? `#${str(athlete.jersey)}` : "—" },
        { label: "Team", value: player.teamName ?? "—" },
        { label: "Height", value: str(athlete.displayHeight, "—") },
        { label: "Weight", value: str(athlete.displayWeight, "—") },
        { label: "Age", value: str(athlete.age, "—") },
      ];

      // The gamelog endpoint keys events by id and lists them under seasonTypes.
      const events = obj(dig(logPayload, "events"));
      const gameLog = Object.entries(events)
        .slice(0, 12)
        .map(([, value]) => {
          const entry = obj(value);
          return {
            opponent: str(dig(entry, "opponent.abbreviation"), "—"),
            date: str(entry.gameDate),
            columns: arr(dig(logPayload, "names")).map((n) => str(n)),
            values: arr(entry.stats).map((s) => str(s, "—")),
          };
        });

      return {
        player,
        bio,
        seasonStats: normalizeStatGroups(statsPayload),
        gameLog,
        news: [],
      } satisfies PlayerDetail;
    },
    () => fixturePlayerDetail(league, playerId),
  );
}

/* -------------------------------------------------------------------------- */
/* Standings                                                                  */
/* -------------------------------------------------------------------------- */

export async function getStandings(league: LeagueId): Promise<DataEnvelope<StandingGroup[]>> {
  const config = LEAGUES[league];

  return resolve(
    async () => {
      const url = `${SITE_V2}/${config.espnPath}/standings?level=1`;
      const payload = await fetchEspn(url, { revalidate: 900 });

      const groups = arr(dig(payload, "children")).length
        ? arr(dig(payload, "children"))
        : [obj(payload)];

      return groups
        .map((rawGroup) => {
          const group = obj(rawGroup);
          const entries = arr(dig(group, "standings.entries"));
          if (!entries.length) return null;

          const columns = arr(dig(entries[0], "stats"))
            .map((stat) => str(obj(stat).abbreviation) || str(obj(stat).name))
            .slice(0, 4);

          return {
            name: str(group.name) || str(group.displayName) || config.label,
            columns,
            rows: entries.map((rawEntry) => {
              const entry = obj(rawEntry);
              return {
                team: normalizeTeam(entry.team, league),
                stats: arr(entry.stats)
                  .slice(0, 4)
                  .map((stat) => ({
                    label: str(obj(stat).abbreviation) || str(obj(stat).name),
                    value: str(obj(stat).displayValue, "—"),
                  })),
              };
            }),
          } satisfies StandingGroup;
        })
        .filter((group): group is StandingGroup => group !== null);
    },
    () => fixtureStandings(league),
    (groups) => groups.length === 0,
  );
}

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

const SEARCH_TYPE_MAP: Record<string, "player" | "team"> = {
  player: "player",
  athlete: "player",
  team: "team",
};

export async function search(
  query: string,
  leagues: LeagueId[],
): Promise<DataEnvelope<SearchResult[]>> {
  const trimmed = query.trim();
  if (!trimmed) return envelope([], "live");

  return resolve(
    async () => {
      const url = `${WEB_API}/search?query=${encodeURIComponent(trimmed)}&limit=20&mode=prefix`;
      const payload = await fetchEspn(url, { revalidate: 120 });

      const results: SearchResult[] = [];

      for (const rawGroup of arr(obj(payload).results)) {
        const group = obj(rawGroup);
        const type = SEARCH_TYPE_MAP[str(group.type).toLowerCase()];
        if (!type) continue;

        for (const rawItem of arr(group.contents)) {
          const item = obj(rawItem);
          // ESPN returns every sport; keep only leagues we actually model.
          const leagueSlug = str(dig(item, "sport")).toLowerCase();
          const league =
            leagues.find((id) => LEAGUES[id].espnPath.endsWith(leagueSlug)) ??
            leagues.find((id) => LEAGUES[id].espnPath.includes(leagueSlug));
          if (!league) continue;

          const id = str(item.id) || str(dig(item, "uid"));
          if (!id) continue;

          results.push({
            type,
            id,
            league,
            title: str(item.displayName) || str(item.title),
            subtitle: str(item.subtitle) || LEAGUES[league].label,
            image: str(dig(item, "image.default")) || undefined,
            href: type === "player" ? `/player/${league}/${id}` : `/team/${league}/${id}`,
          });
        }
      }

      return results;
    },
    () => fixtureSearch(trimmed, leagues),
    (results) => results.length === 0,
  );
}

/** Used by the game screen to label which side is home. */
export function homeAwayOf(event: SportEvent) {
  if (!isMatch(event)) return { home: undefined, away: undefined };
  return {
    home: event.competitors.find((c) => c.homeAway === "home"),
    away: event.competitors.find((c) => c.homeAway === "away"),
  };
}

export { num };
