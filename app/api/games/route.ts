import { NextRequest, NextResponse } from "next/server";
import { fetchGamesForScope } from "@/lib/espn/service";
import { apiFail } from "@/lib/api/errors";
import {
  allowRequest,
  clientKey,
  rateLimitResponse,
} from "@/lib/api/rateLimit";
import { sanitizeTimezone } from "@/lib/utils/date";
import type { DateScope, League } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCOPES = new Set<DateScope>([
  "previous",
  "yesterday",
  "today",
  "upcoming",
]);
const LEAGUES = new Set<League | "all">(["NFL", "NBA", "CFB", "CBB", "all"]);

/**
 * GET /api/games?league=all&dateScope=today&teamId=&timezone=
 * Server-side ESPN scoreboard. User filters (favorites / watching) stay client-side.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const leagueParam = (searchParams.get("league") ?? "all") as League | "all";
    const dateScope = (searchParams.get("dateScope") ?? "today") as DateScope;
    const teamId = searchParams.get("teamId")?.slice(0, 64) || undefined;
    const timezone = sanitizeTimezone(searchParams.get("timezone"));

    if (!SCOPES.has(dateScope)) {
      return NextResponse.json(
        { error: "Invalid dateScope" },
        { status: 400 }
      );
    }
    if (!LEAGUES.has(leagueParam)) {
      return NextResponse.json({ error: "Invalid league" }, { status: 400 });
    }

    const limit = dateScope === "upcoming" ? 20 : 60;
    if (!allowRequest(`games:${clientKey(request)}`, limit)) {
      return rateLimitResponse();
    }

    const games = await fetchGamesForScope({
      league: leagueParam,
      dateScope,
      teamId,
      timezone,
    });

    const hasLive = games.some((g) => g.status === "live");
    const res = NextResponse.json({
      games,
      fetchedAt: new Date().toISOString(),
    });
    res.headers.set(
      "Cache-Control",
      hasLive
        ? "public, s-maxage=15, stale-while-revalidate=15"
        : "public, s-maxage=60, stale-while-revalidate=120"
    );
    return res;
  } catch (error) {
    return apiFail("api/games", error, "Failed to fetch games");
  }
}
