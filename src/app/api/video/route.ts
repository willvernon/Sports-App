import { NextResponse } from "next/server";
import { isLeagueId } from "@/lib/leagues";
import type { VideoChannelId, VideoScope } from "@/lib/types";
import { getVideos } from "@/lib/video";

const VALID_CHANNELS: VideoChannelId[] = ["mcafee", "espn", "barstool", "other"];

/**
 * Backs the video rail's scope and channel toggles.
 *
 * This runs server-side so the YouTube key never reaches the browser, and so
 * the response can be cached — YouTube search costs 100 quota units a call.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const league = searchParams.get("league") ?? "";
  if (!isLeagueId(league)) {
    return NextResponse.json({ error: "unknown league" }, { status: 400 });
  }

  const subject = (searchParams.get("subject") ?? "").slice(0, 120).trim();
  if (!subject) {
    return NextResponse.json({ error: "subject is required" }, { status: 400 });
  }

  const scope: VideoScope = searchParams.get("scope") === "team" ? "team" : "game";

  const channels = (searchParams.get("channels") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is VideoChannelId =>
      VALID_CHANNELS.includes(value as VideoChannelId),
    );

  const videos = await getVideos({ league, subject, scope, channels, limit: 12 });

  return NextResponse.json(
    { videos },
    { headers: { "cache-control": "public, max-age=300, stale-while-revalidate=1800" } },
  );
}
