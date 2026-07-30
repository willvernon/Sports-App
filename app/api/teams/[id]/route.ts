import { NextRequest, NextResponse } from "next/server";
import { fetchTeamProfile } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const profile = await fetchTeamProfile(id);
    if (!profile) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }
    const res = NextResponse.json({ profile });
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=3600"
    );
    return res;
  } catch (error) {
    console.error("[api/teams/id]", error);
    return NextResponse.json(
      { error: "Failed to fetch team" },
      { status: 502 }
    );
  }
}
