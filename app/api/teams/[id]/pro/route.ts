import { NextRequest, NextResponse } from "next/server";
import { fetchTeamPro } from "@/lib/espn/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const params = await Promise.resolve(context.params);
    const id = decodeURIComponent(params.id);
    const pro = await fetchTeamPro(id);
    if (!pro) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }
    const res = NextResponse.json(pro);
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=3600"
    );
    return res;
  } catch (error) {
    console.error("[api/teams/id/pro]", error);
    return NextResponse.json(
      { error: "Failed to fetch team pro" },
      { status: 502 }
    );
  }
}
