import { impliedProbability } from "../format";
import { LEAGUES } from "../leagues";
import type { LeagueId, OddsLine, SportEvent } from "../types";
import { isMatch } from "../types";

/**
 * Betting lines.
 *
 * The app is written against this interface, never against a specific book or
 * vendor. Today there are two implementations: a deterministic mock, and The
 * Odds API. Dropping `ODDS_API_KEY` into the environment switches the whole app
 * over — no other code changes.
 *
 * Mock lines always carry `simulated: true`, and the UI is required to label
 * them, so simulated numbers can never be mistaken for a real price.
 */

export interface OddsProvider {
  readonly name: string;
  readonly simulated: boolean;
  getLines(events: SportEvent[]): Promise<Map<string, OddsLine>>;
}

/* -------------------------------------------------------------------------- */
/* Mock provider                                                              */
/* -------------------------------------------------------------------------- */

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed: string) {
  let state = hash(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

/** Typical totals by sport, so mock numbers land in believable territory. */
const TOTAL_RANGES: Record<string, [number, number]> = {
  football: [38, 54],
  basketball: [208, 238],
  baseball: [7, 11],
  hockey: [5.5, 7],
  soccer: [2, 4],
};

function mockLine(event: SportEvent): OddsLine | null {
  if (!isMatch(event)) return null;

  const config = LEAGUES[event.league];
  const random = seeded(`odds-${event.id}`);

  // Spread in half-point steps; soccer/hockey get tight lines, football wide.
  const magnitude = config.sport === "football" ? 14 : config.sport === "basketball" ? 12 : 2.5;
  const rawSpread = (random() - 0.5) * 2 * magnitude;
  const homeLine = Math.round(rawSpread * 2) / 2;

  const [totalMin, totalMax] = TOTAL_RANGES[config.sport] ?? [40, 50];
  const total = Math.round((totalMin + random() * (totalMax - totalMin)) * 2) / 2;

  // Convert the spread into a plausible moneyline pair.
  const favored = homeLine < 0;
  const strength = Math.min(0.42, Math.abs(homeLine) / (magnitude * 2.4));
  const favPrice = -Math.round((110 + strength * 620) / 5) * 5;
  const dogPrice = Math.round((100 + strength * 540) / 5) * 5;

  const moneyline = favored
    ? { home: favPrice, away: dogPrice }
    : { home: dogPrice, away: favPrice };

  const line: OddsLine = {
    eventId: event.id,
    league: event.league,
    book: "simulated",
    // Deliberately not a book name — nothing here came from a real sportsbook.
    bookLabel: "Sample line",
    spread: config.hasSpread
      ? {
          homeLine,
          homePrice: -110,
          awayLine: -homeLine,
          awayPrice: -110,
        }
      : undefined,
    total: { points: total, overPrice: -110, underPrice: -110 },
    moneyline: {
      ...moneyline,
      draw: config.sport === "soccer" ? Math.round((220 + random() * 180) / 5) * 5 : undefined,
    },
    updatedAt: new Date().toISOString(),
    simulated: true,
  };

  line.homeWinProbability = impliedProbability(line.moneyline?.home);
  return line;
}

export class MockOddsProvider implements OddsProvider {
  readonly name = "Simulated";
  readonly simulated = true;

  async getLines(events: SportEvent[]): Promise<Map<string, OddsLine>> {
    const out = new Map<string, OddsLine>();
    for (const event of events) {
      const line = mockLine(event);
      if (line) out.set(event.id, line);
    }
    return out;
  }
}

/* -------------------------------------------------------------------------- */
/* The Odds API                                                               */
/* -------------------------------------------------------------------------- */

const ODDS_API_BASE = "https://api.the-odds-api.com/v4";

interface OddsApiOutcome {
  name?: string;
  price?: number;
  point?: number;
}

interface OddsApiMarket {
  key?: string;
  outcomes?: OddsApiOutcome[];
}

interface OddsApiBookmaker {
  key?: string;
  title?: string;
  markets?: OddsApiMarket[];
}

interface OddsApiEvent {
  id?: string;
  commence_time?: string;
  home_team?: string;
  away_team?: string;
  bookmakers?: OddsApiBookmaker[];
}

/**
 * The Odds API keys events by its own ids and team *names*, so lines have to be
 * matched back to ESPN events by team name and kickoff window rather than id.
 */
export class TheOddsApiProvider implements OddsProvider {
  readonly name = "The Odds API";
  readonly simulated = false;

  constructor(
    private readonly apiKey: string,
    private readonly preferredBook = "draftkings",
  ) {}

  async getLines(events: SportEvent[]): Promise<Map<string, OddsLine>> {
    const out = new Map<string, OddsLine>();
    const byLeague = new Map<LeagueId, SportEvent[]>();

    for (const event of events) {
      if (!isMatch(event)) continue;
      if (event.status.state === "final") continue;
      const list = byLeague.get(event.league) ?? [];
      list.push(event);
      byLeague.set(event.league, list);
    }

    await Promise.all(
      [...byLeague.entries()].map(async ([league, leagueEvents]) => {
        const sportKey = LEAGUES[league].oddsKey;
        if (!sportKey) return;

        try {
          const url =
            `${ODDS_API_BASE}/sports/${sportKey}/odds` +
            `?apiKey=${this.apiKey}&regions=us&markets=h2h,spreads,totals&oddsFormat=american`;

          const response = await fetch(url, { next: { revalidate: 120 } });
          if (!response.ok) return;

          const payload = (await response.json()) as OddsApiEvent[];
          for (const apiEvent of payload) {
            const matched = this.matchEvent(apiEvent, leagueEvents);
            if (!matched) continue;
            const line = this.toOddsLine(apiEvent, matched);
            if (line) out.set(matched.id, line);
          }
        } catch {
          // A failed league just means no lines for it; the UI shows a dash.
        }
      }),
    );

    return out;
  }

  /** Loose name match — "LA Lakers" vs "Los Angeles Lakers" has to survive. */
  private matchEvent(apiEvent: OddsApiEvent, candidates: SportEvent[]): SportEvent | null {
    const home = (apiEvent.home_team ?? "").toLowerCase();
    const away = (apiEvent.away_team ?? "").toLowerCase();
    if (!home || !away) return null;

    const commence = apiEvent.commence_time ? new Date(apiEvent.commence_time).getTime() : NaN;

    for (const candidate of candidates) {
      if (!isMatch(candidate)) continue;
      const candidateHome = candidate.competitors.find((c) => c.homeAway === "home")?.team;
      const candidateAway = candidate.competitors.find((c) => c.homeAway === "away")?.team;
      if (!candidateHome || !candidateAway) continue;

      const homeMatch =
        home.includes(candidateHome.name.toLowerCase()) ||
        candidateHome.displayName.toLowerCase().includes(home);
      const awayMatch =
        away.includes(candidateAway.name.toLowerCase()) ||
        candidateAway.displayName.toLowerCase().includes(away);
      if (!homeMatch || !awayMatch) continue;

      // Guard against two meetings of the same pair inside one slate.
      if (!Number.isNaN(commence)) {
        const start = new Date(candidate.status.startsAt).getTime();
        if (Math.abs(start - commence) > 12 * 3_600_000) continue;
      }

      return candidate;
    }

    return null;
  }

  private toOddsLine(apiEvent: OddsApiEvent, event: SportEvent): OddsLine | null {
    if (!isMatch(event)) return null;

    const bookmakers = apiEvent.bookmakers ?? [];
    const book =
      bookmakers.find((b) => b.key === this.preferredBook) ?? bookmakers[0];
    if (!book) return null;

    const homeName = (apiEvent.home_team ?? "").toLowerCase();
    const awayName = (apiEvent.away_team ?? "").toLowerCase();
    const marketOf = (key: string) => book.markets?.find((m) => m.key === key);
    const outcomeFor = (market: OddsApiMarket | undefined, name: string) =>
      market?.outcomes?.find((o) => (o.name ?? "").toLowerCase() === name);

    const h2h = marketOf("h2h");
    const spreads = marketOf("spreads");
    const totals = marketOf("totals");

    const line: OddsLine = {
      eventId: event.id,
      league: event.league,
      book: book.key ?? "unknown",
      bookLabel: book.title ?? "Book",
      moneyline: {
        home: outcomeFor(h2h, homeName)?.price,
        away: outcomeFor(h2h, awayName)?.price,
        draw: outcomeFor(h2h, "draw")?.price,
      },
      spread: spreads
        ? {
            homeLine: outcomeFor(spreads, homeName)?.point,
            homePrice: outcomeFor(spreads, homeName)?.price,
            awayLine: outcomeFor(spreads, awayName)?.point,
            awayPrice: outcomeFor(spreads, awayName)?.price,
          }
        : undefined,
      total: totals
        ? {
            points: outcomeFor(totals, "over")?.point,
            overPrice: outcomeFor(totals, "over")?.price,
            underPrice: outcomeFor(totals, "under")?.price,
          }
        : undefined,
      updatedAt: new Date().toISOString(),
      simulated: false,
    };

    line.homeWinProbability = impliedProbability(line.moneyline?.home);
    return line;
  }
}

/* -------------------------------------------------------------------------- */
/* Selection                                                                  */
/* -------------------------------------------------------------------------- */

export function getOddsProvider(): OddsProvider {
  const key = process.env.ODDS_API_KEY?.trim();
  if (key) {
    return new TheOddsApiProvider(key, process.env.ODDS_PREFERRED_BOOK?.trim() || "draftkings");
  }
  return new MockOddsProvider();
}

export async function getOddsFor(events: SportEvent[]): Promise<Map<string, OddsLine>> {
  const provider = getOddsProvider();
  try {
    return await provider.getLines(events);
  } catch {
    // Never let an odds outage take the feed down — it's a garnish, not the meal.
    return new Map();
  }
}
