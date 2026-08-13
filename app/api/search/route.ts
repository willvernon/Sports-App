import { NextRequest, NextResponse } from "next/server";
import { searchLive } from "@/lib/espn/service";
import { apiFail } from "@/lib/api/errors";
import {
  allowRequest,
  clientKey,
  rateLimitResponse,
} from "@/lib/api/rateLimit";
import type { SearchType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = new Set<SearchType>(["all", "players", "teams", "games"]);
const MAX_QUERY = 80;

/**
 * GET /api/search?q=mahomes&type=all
 */
export async function GET(request: NextRequest) {
  try {
    const raw = request.nextUrl.searchParams.get("q") ?? "";
    const q = raw.slice(0, MAX_QUERY);
    const typeParam = (request.nextUrl.searchParams.get("type") ??
      "all") as SearchType;
    if (!TYPES.has(typeParam)) {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }
    if (q.trim().length < 2) {
      return NextResponse.json({ players: [], teams: [], games: [] });
    }

    if (!allowRequest(`search:${clientKey(request)}`, 40)) {
      return rateLimitResponse();
    }

    const result = await searchLive({ q, type: typeParam });
    const res = NextResponse.json(result);
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=30, stale-while-revalidate=120"
    );
    return res;
  } catch (error) {
    return apiFail("api/search", error, "Search failed");
  }
}
