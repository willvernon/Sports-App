import { notFound } from "next/navigation";
import { BackHeader } from "@/components/BackHeader";
import { GameDetailClient } from "@/components/GameDetailClient";
import { SourceNotice } from "@/components/ui";
import { WatchGameButton } from "@/components/WatchGameButton";
import { getGameDetail } from "@/lib/espn";
import { isLeagueId } from "@/lib/leagues";
import { getOddsFor } from "@/lib/odds";
import { isMatch } from "@/lib/types";
import { getVideos, subjectFor } from "@/lib/video";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ league: string; id: string }>;
}

export default async function GamePage({ params }: PageProps) {
  const { league, id } = await params;
  if (!isLeagueId(league)) notFound();

  const detail = await getGameDetail(league, id);
  if (!detail.data) notFound();

  const { event } = detail.data;

  // Odds and the first page of video are independent of each other; fetching
  // them together keeps the detail screen to a single render pass.
  const [oddsMap, videos] = await Promise.all([
    getOddsFor([event]),
    getVideos({
      league,
      subject: subjectFor(event, "game"),
      scope: "game",
      channels: [],
      limit: 12,
    }),
  ]);

  const title = isMatch(event) ? event.shortName : event.name;

  return (
    <main>
      <BackHeader title={title} action={<WatchGameButton event={event} />} />
      <SourceNotice source={detail.source} reason={detail.degradedReason} />
      <GameDetailClient detail={detail.data} odds={oddsMap.get(event.id)} videos={videos} />
    </main>
  );
}
