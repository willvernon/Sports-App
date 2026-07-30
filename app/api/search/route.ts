import { NextRequest, NextResponse } from "next/server";
import { searchLive } from "@/lib/espn/service";
import type { SearchType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = new Set<SearchType>(["all", "players", "teams", "games"]);

/**
 * GET /api/search?q=mahomes&type=all
 */
export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const typeParam = (request.nextUrl.searchParams.get("type") ??
      "all") as SearchType;
    if (!TYPES.has(typeParam)) {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }
    if (!q.trim()) {
      return NextResponse.json({ players: [], teams: [], games: [] });
    }

    const result = await searchLive({ q, type: typeParam });
    const res = NextResponse.json(result);
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=30, stale-while-revalidate=120"
    );
    return res;
  } catch (error) {
    console.error("[api/search]", error);
    return NextResponse.json({ error: "Search failed" }, { status: 502 });
  }
}
