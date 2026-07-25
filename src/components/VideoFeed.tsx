"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatViews, timeAgo } from "@/lib/format";
import type { LeagueId, VideoChannelId, VideoItem, VideoScope } from "@/lib/types";
import { VIDEO_CHANNELS } from "@/lib/video";
import { PlayIcon } from "./icons";
import { SimulatedTag, Skeleton } from "./ui";

/**
 * Video feed with the two toggles this app is supposed to have:
 *
 *   scope   — "This game" vs "This team", so you can jump from a single
 *             matchup's reaction to a team's ongoing coverage without leaving
 *   channel — Pat McAfee / ESPN / Barstool, multi-select, because people follow
 *             shows as much as they follow teams
 *
 * The first page is server-rendered; toggling refetches through /api/video so
 * the YouTube key stays server-side.
 */
export function VideoFeed({
  league,
  gameSubject,
  teamSubject,
  initialVideos,
  initialScope = "game",
}: {
  league: LeagueId;
  gameSubject: string;
  /** Omitted for events with no single team context, e.g. a golf tournament. */
  teamSubject?: string;
  initialVideos: VideoItem[];
  initialScope?: VideoScope;
}) {
  const [scope, setScope] = useState<VideoScope>(initialScope);
  const [channels, setChannels] = useState<VideoChannelId[]>([]);
  const [videos, setVideos] = useState(initialVideos);
  const [loading, setLoading] = useState(false);

  // Skip the opening fetch only when the server already handed us that exact
  // page. Mounted with an empty list (e.g. after switching subject on Watch),
  // we do need to go fetch.
  const skipInitialFetch = useRef(initialVideos.length > 0);
  const requestId = useRef(0);

  const subject = scope === "team" && teamSubject ? teamSubject : gameSubject;

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);

    try {
      const params = new URLSearchParams({ league, subject, scope });
      if (channels.length) params.set("channels", channels.join(","));

      const response = await fetch(`/api/video?${params}`);
      if (!response.ok) throw new Error("video request failed");

      const payload = (await response.json()) as { videos: VideoItem[] };
      // Ignore responses from toggles the user has already moved past.
      if (id === requestId.current) setVideos(payload.videos);
    } catch {
      if (id === requestId.current) setVideos([]);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [league, subject, scope, channels]);

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false;
      return;
    }
    void load();
  }, [load]);

  const toggleChannel = (id: VideoChannelId) => {
    setChannels((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  };

  return (
    <section id="video" className="scroll-mt-24">
      <div className="flex items-center justify-between px-4 pb-2 pt-1">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
          Watch
        </h2>
        {videos.some((video) => video.simulated) ? <SimulatedTag /> : null}
      </div>

      {teamSubject ? (
        <div className="px-4 pb-2">
          <div className="inline-flex rounded-full bg-[var(--color-surface-2)] p-0.5">
            {(
              [
                { id: "game" as const, label: "This game" },
                { id: "team" as const, label: "This team" },
              ]
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setScope(option.id)}
                aria-pressed={scope === option.id}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  scope === option.id
                    ? "bg-[var(--color-text)] text-[var(--color-ink)]"
                    : "text-[var(--color-muted)]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rail flex gap-1.5 px-4 pb-3">
        <button
          type="button"
          onClick={() => setChannels([])}
          aria-pressed={channels.length === 0}
          className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${
            channels.length === 0
              ? "bg-[var(--color-text)] text-[var(--color-ink)]"
              : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
          }`}
        >
          All shows
        </button>

        {VIDEO_CHANNELS.map((channel) => {
          const active = channels.includes(channel.id);
          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => toggleChannel(channel.id)}
              aria-pressed={active}
              className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors"
              style={
                active
                  ? { background: channel.accent, color: "#08080a" }
                  : { background: "var(--color-surface-2)", color: "var(--color-muted)" }
              }
            >
              {channel.shortLabel}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rail flex gap-2.5 px-4">
          {[0, 1, 2].map((index) => (
            <div key={index} className="w-[248px] shrink-0">
              <Skeleton className="aspect-video w-full rounded-xl" />
              <Skeleton className="mt-2 h-3.5 w-full rounded" />
              <Skeleton className="mt-1.5 h-3 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : videos.length ? (
        <div className="rail flex gap-2.5 px-4">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      ) : (
        <p className="px-4 text-[13px] text-[var(--color-faint)]">
          No clips found for this filter.
        </p>
      )}
    </section>
  );
}

function VideoCard({ video }: { video: VideoItem }) {
  const channel = VIDEO_CHANNELS.find((c) => c.id === video.channelId);
  const accent = channel?.accent ?? "var(--color-accent)";

  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      className="w-[248px] shrink-0 active:opacity-80"
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-[var(--color-surface-2)]">
        {video.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnail}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          // Mock cards have no thumbnail to show; a channel-tinted panel keeps
          // the rail looking deliberate rather than broken.
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${accent}2e, var(--color-surface-3))` }}
          >
            <span className="rounded-full bg-[var(--color-ink)]/55 p-2.5 text-white">
              <PlayIcon className="h-4 w-4" />
            </span>
          </div>
        )}

        {video.duration ? (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white tabular">
            {video.duration}
          </span>
        ) : null}
      </div>

      <p className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--color-text)]">
        {video.title}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--color-faint)]">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
        {video.channelTitle}
        <span>·</span>
        {timeAgo(video.published)}
        {video.views ? <span>· {formatViews(video.views)}</span> : null}
      </p>
    </a>
  );
}
