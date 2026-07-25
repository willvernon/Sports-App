"use client";

import { useState } from "react";
import type { LeagueId, VideoItem } from "@/lib/types";
import { LEAGUES } from "@/lib/leagues";
import { VideoFeed } from "./VideoFeed";

export interface WatchSubject {
  id: string;
  label: string;
  sublabel?: string;
  league: LeagueId;
  scope: "game" | "team";
  subject: string;
  teamSubject?: string;
}

/**
 * The Watch tab.
 *
 * Rather than a generic video list, this is subject-first: pick a team you
 * follow or a game on today's slate, and the rail below re-queries for it. The
 * channel filter and game/team toggle come along from VideoFeed, so the same
 * McAfee/ESPN/Barstool controls work everywhere clips appear.
 */
export function WatchClient({
  subjects,
  initialVideos,
}: {
  subjects: WatchSubject[];
  initialVideos: VideoItem[];
}) {
  const [activeId, setActiveId] = useState(subjects[0]?.id);
  const active = subjects.find((subject) => subject.id === activeId) ?? subjects[0];

  if (!active) {
    return (
      <p className="px-4 pt-4 text-[13px] text-[var(--color-faint)]">
        Follow a team or wait for today&apos;s slate to load to see clips here.
      </p>
    );
  }

  return (
    <>
      <div className="rail flex gap-1.5 px-4 pb-1 pt-1">
        {subjects.map((subject) => {
          const isActive = subject.id === active.id;
          const league = LEAGUES[subject.league];

          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => setActiveId(subject.id)}
              aria-pressed={isActive}
              className={`flex shrink-0 flex-col items-start rounded-xl px-3.5 py-2 text-left transition-colors ${
                isActive ? "bg-[var(--color-surface-3)]" : "bg-[var(--color-surface-2)]"
              }`}
            >
              <span
                className="text-[9.5px] font-bold uppercase tracking-wider"
                style={{ color: league.accent }}
              >
                {league.label}
              </span>
              <span className="text-[13px] font-semibold text-[var(--color-text)]">
                {subject.label}
              </span>
              {subject.sublabel ? (
                <span className="text-[10.5px] text-[var(--color-faint)]">{subject.sublabel}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Remounting on subject change resets the scope and channel filters,
          which is what you want when you switch to a different game. */}
      <VideoFeed
        key={active.id}
        league={active.league}
        gameSubject={active.subject}
        teamSubject={active.teamSubject}
        initialVideos={active.id === subjects[0]?.id ? initialVideos : []}
        initialScope={active.scope}
      />
    </>
  );
}
