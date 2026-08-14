import { NextRequest, NextResponse } from "next/server";
import { fetchTeamPerformances } from "@/lib/espn/service";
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
    const performances = await fetchTeamPerformances(id);
    const res = NextResponse.json({ performances });
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=120, stale-while-revalidate=600"
    );
    return res;
  } catch (error) {
    return apiFail("api/teams/id/schedule", error, "Failed to fetch schedule");
  }
}
