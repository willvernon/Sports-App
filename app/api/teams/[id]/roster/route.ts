import { NextRequest, NextResponse } from "next/server";
import { fetchTeamRoster } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const roster = await fetchTeamRoster(id);
    const res = NextResponse.json({ roster });
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400"
    );
    return res;
  } catch (error) {
    console.error("[api/teams/id/roster]", error);
    return NextResponse.json(
      { error: "Failed to fetch roster" },
      { status: 502 }
    );
  }
}
