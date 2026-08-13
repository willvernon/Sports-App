import { NextRequest, NextResponse } from "next/server";
import { fetchGamePro } from "@/lib/espn/service";
import { apiFail } from "@/lib/api/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const pro = await fetchGamePro(id);
    if (!pro) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    const live = pro.gameStatus === "live";
    const res = NextResponse.json(pro);
    res.headers.set(
      "Cache-Control",
      live
        ? "public, s-maxage=20, stale-while-revalidate=20"
        : "public, s-maxage=60, stale-while-revalidate=120"
    );
    return res;
  } catch (error) {
    return apiFail(
      "api/games/id/pro",
      error,
      "Failed to fetch game pro context"
    );
  }
}
