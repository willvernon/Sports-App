import { WatchClient, type WatchSubject } from "@/components/WatchClient";
import { EmptyState } from "@/components/ui";
import { getFeed } from "@/lib/espn";
import { readPreferences } from "@/lib/prefs.server";
import { isMatch } from "@/lib/types";
import { getVideos, subjectFor } from "@/lib/video";

export const dynamic = "force-dynamic";

/**
 * Video hub. Subjects are drawn from what the user actually cares about right
 * now: teams they follow first, then the live and upcoming games on today's
 * slate.
 */
export default async function WatchPage() {
  const prefs = await readPreferences();
  const feed = await getFeed(prefs.leagues, 0);

  const subjects: WatchSubject[] = [];

  for (const team of prefs.teams.slice(0, 6)) {
    subjects.push({
      id: `team-${team.league}-${team.teamId}`,
      label: team.displayName,
      sublabel: "Team coverage",
      league: team.league,
      scope: "team",
      subject: team.displayName,
    });
  }

  const ranked = [...feed.data].sort((a, b) => {
    const weight = (state: string) => (state === "live" ? 0 : state === "pre" ? 1 : 2);
    return weight(a.status.state) - weight(b.status.state);
  });

  for (const event of ranked.slice(0, 10)) {
    const home = isMatch(event)
      ? event.competitors.find((c) => c.homeAway === "home")?.team
      : undefined;

    subjects.push({
      id: `game-${event.id}`,
      label: isMatch(event) ? event.shortName : event.name,
      sublabel: event.status.shortDetail,
      league: event.league,
      scope: "game",
      subject: subjectFor(event, "game"),
      teamSubject: home?.displayName,
    });
  }

  if (!subjects.length) {
    return (
      <main>
        <header className="px-4 pb-2 pt-3">
          <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
            Watch
          </h1>
        </header>
        <div className="pt-4">
          <EmptyState
            title="Nothing to watch yet"
            hint="Follow a team or check back when there are games on the slate."
          />
        </div>
      </main>
    );
  }

  const first = subjects[0];
  const initialVideos = await getVideos({
    league: first.league,
    subject: first.subject,
    scope: first.scope,
    channels: [],
    limit: 12,
  });

  return (
    <main>
      <header className="px-4 pb-2 pt-3">
        <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
          Watch
        </h1>
        <p className="mt-1 text-[12px] text-[var(--color-faint)]">
          Clips and takes on the teams and games you follow
        </p>
      </header>

      <WatchClient subjects={subjects} initialVideos={initialVideos} />
      <div className="h-8" />
    </main>
  );
}
