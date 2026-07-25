import { NextResponse } from "next/server";
import { search } from "@/lib/espn";
import { isLeagueId, LEAGUE_ORDER } from "@/lib/leagues";
import type { LeagueId } from "@/lib/types";

/** Backs the instant-search field. Kept server-side so results can be cached. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").slice(0, 80).trim();

  if (query.length < 2) {
    return NextResponse.json({ results: [], source: "live" });
  }

  const requested = (searchParams.get("leagues") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is LeagueId => isLeagueId(value));

  // Searching every league we model is the right default — people look up
  // players from leagues they don't follow all the time.
  const leagues = requested.length ? requested : LEAGUE_ORDER;

  const results = await search(query, leagues);

  return NextResponse.json(
    { results: results.data, source: results.source },
    { headers: { "cache-control": "public, max-age=60, stale-while-revalidate=600" } },
  );
}
