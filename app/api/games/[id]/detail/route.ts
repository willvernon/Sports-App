import { NextRequest, NextResponse } from "next/server";
import { fetchGameDetail } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const detail = await fetchGameDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    const live = detail.header.status === "live";
    const res = NextResponse.json(detail);
    res.headers.set(
      "Cache-Control",
      live
        ? "public, s-maxage=15, stale-while-revalidate=15"
        : "public, s-maxage=60, stale-while-revalidate=120"
    );
    return res;
  } catch (error) {
    console.error("[api/games/id/detail]", error);
    return NextResponse.json(
      { error: "Failed to fetch game detail" },
      { status: 502 }
    );
  }
}
