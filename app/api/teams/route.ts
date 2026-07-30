import { NextRequest, NextResponse } from "next/server";
import { fetchAllTeams } from "@/lib/espn/service";
import type { League } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LEAGUES = new Set<League>(["NFL", "NBA", "CFB", "CBB"]);

/**
 * GET /api/teams?league=NFL
 */
export async function GET(request: NextRequest) {
  try {
    const leagueParam = request.nextUrl.searchParams.get("league");
    let league: League | undefined;
    if (leagueParam) {
      if (!LEAGUES.has(leagueParam as League)) {
        return NextResponse.json({ error: "Invalid league" }, { status: 400 });
      }
      league = leagueParam as League;
    }

    const teams = await fetchAllTeams(league);
    const res = NextResponse.json({ teams });
    // Team directories change rarely.
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=86400, stale-while-revalidate=604800"
    );
    return res;
  } catch (error) {
    console.error("[api/teams]", error);
    return NextResponse.json(
      { error: "Failed to fetch teams" },
      { status: 502 }
    );
  }
}
