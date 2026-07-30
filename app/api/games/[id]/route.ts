import { NextRequest, NextResponse } from "next/server";
import { fetchGameById } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const game = await fetchGameById(id);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    const res = NextResponse.json({ game });
    const ttl = game.status === "live" ? 15 : game.status === "final" ? 300 : 60;
    res.headers.set(
      "Cache-Control",
      `public, s-maxage=${ttl}, stale-while-revalidate=${ttl}`
    );
    return res;
  } catch (error) {
    console.error("[api/games/id]", error);
    return NextResponse.json(
      { error: "Failed to fetch game" },
      { status: 502 }
    );
  }
}
