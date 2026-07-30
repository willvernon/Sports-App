import { NextRequest, NextResponse } from "next/server";
import { fetchPlayerProfile } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const player = await fetchPlayerProfile(id);
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }
    const res = NextResponse.json({ player });
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=120, stale-while-revalidate=600"
    );
    return res;
  } catch (error) {
    console.error("[api/players/id]", error);
    return NextResponse.json(
      { error: "Failed to fetch player" },
      { status: 502 }
    );
  }
}
