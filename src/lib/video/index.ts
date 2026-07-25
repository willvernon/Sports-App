import { LEAGUES } from "../leagues";
import type { LeagueId, SportEvent, VideoChannelId, VideoItem, VideoScope } from "../types";
import { isMatch } from "../types";

/**
 * Video rails.
 *
 * The product requirement is specific: for any game or team, show what the big
 * shows are actually saying about it, filterable to Pat McAfee / ESPN /
 * Barstool, and switchable between "this game" and "this team" context. That
 * shape is encoded in `VideoQuery` so both the mock and the real YouTube
 * implementation have to satisfy it.
 */

export interface VideoQuery {
  scope: VideoScope;
  /** Free-text subject: "Chiefs vs Bills" or "Kansas City Chiefs". */
  subject: string;
  league: LeagueId;
  /** Empty means "all channels". */
  channels: VideoChannelId[];
  limit?: number;
}

export interface VideoProvider {
  readonly name: string;
  readonly simulated: boolean;
  search(query: VideoQuery): Promise<VideoItem[]>;
}

/** The shows the user called out, plus a catch-all bucket. */
export const VIDEO_CHANNELS: {
  id: VideoChannelId;
  label: string;
  shortLabel: string;
  youtubeChannelId?: string;
  accent: string;
}[] = [
  {
    id: "mcafee",
    label: "The Pat McAfee Show",
    shortLabel: "McAfee",
    youtubeChannelId: "UCxcTeAKWJca6XyJ37_ZoKIQ",
    accent: "#f5c518",
  },
  {
    id: "espn",
    label: "ESPN",
    shortLabel: "ESPN",
    youtubeChannelId: "UCiWLfSweyRNmLpgEHekhoAg",
    accent: "#d00",
  },
  {
    id: "barstool",
    label: "Barstool Sports",
    shortLabel: "Barstool",
    youtubeChannelId: "UCgTOphSpwsXPB6hZaHiVoHA",
    accent: "#00a3e0",
  },
];

const CHANNEL_BY_YOUTUBE_ID = new Map(
  VIDEO_CHANNELS.filter((c) => c.youtubeChannelId).map((c) => [c.youtubeChannelId!, c.id]),
);

/** Build the subject string for a given event and scope. */
export function subjectFor(event: SportEvent, scope: VideoScope, teamName?: string): string {
  if (scope === "team" && teamName) return teamName;

  if (isMatch(event)) {
    const away = event.competitors.find((c) => c.homeAway === "away")?.team;
    const home = event.competitors.find((c) => c.homeAway === "home")?.team;
    if (scope === "team") return home?.displayName ?? event.shortName;
    if (away && home) return `${away.name} vs ${home.name}`;
  }

  return event.name;
}

/* -------------------------------------------------------------------------- */
/* Mock provider                                                              */
/* -------------------------------------------------------------------------- */

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed: string) {
  let state = hash(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

const TITLE_TEMPLATES: Record<VideoChannelId, string[]> = {
  mcafee: [
    "Pat McAfee Reacts To {subject}",
    "AJ Hawk & Pat Break Down {subject}",
    "{subject} — The Pat McAfee Show Reaction",
    "Pat McAfee: \"{subject} Was ABSOLUTE CHAOS\"",
  ],
  espn: [
    "{subject} Full Game Highlights",
    "First Take debates {subject}",
    "{subject} — Instant Analysis | SportsCenter",
    "Stephen A. sounds off on {subject}",
  ],
  barstool: [
    "Pardon My Take on {subject}",
    "Barstool Reacts: {subject}",
    "{subject} Was An All-Timer | Barstool Sports",
    "The Barstool Rundown — {subject}",
  ],
  other: ["{subject} Breakdown", "Film Study: {subject}", "{subject} — Every Key Play"],
};

function mockVideos(query: VideoQuery): VideoItem[] {
  const channels = query.channels.length
    ? query.channels
    : (["mcafee", "espn", "barstool", "other"] as VideoChannelId[]);

  const limit = query.limit ?? 12;
  const out: VideoItem[] = [];

  channels.forEach((channelId) => {
    const templates = TITLE_TEMPLATES[channelId];
    const perChannel = Math.max(2, Math.ceil(limit / channels.length));

    for (let index = 0; index < perChannel; index += 1) {
      const random = seeded(`${query.subject}-${channelId}-${query.scope}-${index}`);
      const template = templates[Math.floor(random() * templates.length) % templates.length];
      const meta = VIDEO_CHANNELS.find((c) => c.id === channelId);
      const publishedHoursAgo = Math.floor(random() * 72) + index;

      out.push({
        id: `mock-${channelId}-${query.scope}-${index}-${hash(query.subject)}`,
        title: template.replace("{subject}", query.subject),
        channelId,
        channelTitle: meta?.label ?? "Sports Channel",
        // A neutral gradient placeholder keeps the rail looking right without
        // hotlinking thumbnails we have no rights to.
        thumbnail: "",
        published: new Date(Date.now() - publishedHoursAgo * 3_600_000).toISOString(),
        duration: `${Math.floor(random() * 20) + 3}:${`${Math.floor(random() * 60)}`.padStart(2, "0")}`,
        views: Math.floor(random() * 1_400_000) + 8_000,
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query.subject)}`,
        scope: query.scope,
        simulated: true,
      });
    }
  });

  return out
    .sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime())
    .slice(0, limit);
}

export class MockVideoProvider implements VideoProvider {
  readonly name = "Simulated";
  readonly simulated = true;

  async search(query: VideoQuery): Promise<VideoItem[]> {
    return mockVideos(query);
  }
}

/* -------------------------------------------------------------------------- */
/* YouTube Data API v3                                                        */
/* -------------------------------------------------------------------------- */

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelId?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: Record<string, { url?: string }>;
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
}

export class YouTubeVideoProvider implements VideoProvider {
  readonly name = "YouTube";
  readonly simulated = false;

  constructor(private readonly apiKey: string) {}

  async search(query: VideoQuery): Promise<VideoItem[]> {
    const limit = query.limit ?? 12;
    const leagueTerms = LEAGUES[query.league].videoTerms.join(" ");

    // Scope changes the query shape: a game wants reaction to one matchup, a
    // team wants ongoing coverage.
    const intent = query.scope === "game" ? "highlights reaction breakdown" : "news analysis";
    const searchTerm = `${query.subject} ${leagueTerms} ${intent}`.trim();

    const selected = query.channels.length
      ? VIDEO_CHANNELS.filter((c) => query.channels.includes(c.id))
      : [];

    try {
      // With channels selected we query each one directly, which is the only
      // reliable way to surface a specific show. Unfiltered, one broad search
      // costs a quarter of the quota and we classify results afterwards.
      if (selected.length) {
        const perChannel = Math.max(3, Math.ceil(limit / selected.length));
        const batches = await Promise.all(
          selected.map((channel) =>
            this.fetchSearch(searchTerm, perChannel, channel.youtubeChannelId),
          ),
        );
        return this.dedupe(batches.flat(), query.scope).slice(0, limit);
      }

      const items = await this.fetchSearch(searchTerm, limit);
      return this.dedupe(items, query.scope).slice(0, limit);
    } catch {
      return [];
    }
  }

  private async fetchSearch(
    term: string,
    limit: number,
    channelId?: string,
  ): Promise<YouTubeSearchItem[]> {
    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: String(Math.min(25, limit)),
      order: "relevance",
      q: term,
      key: this.apiKey,
    });
    if (channelId) params.set("channelId", channelId);

    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {
      // Search costs 100 quota units; cache hard.
      next: { revalidate: 1800 },
    });
    if (!response.ok) return [];

    const payload = (await response.json()) as YouTubeSearchResponse;
    return payload.items ?? [];
  }

  private dedupe(items: YouTubeSearchItem[], scope: VideoScope): VideoItem[] {
    const seen = new Set<string>();
    const out: VideoItem[] = [];

    for (const item of items) {
      const videoId = item.id?.videoId;
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);

      const snippet = item.snippet ?? {};
      const thumbnails = snippet.thumbnails ?? {};
      const thumbnail =
        thumbnails.medium?.url ?? thumbnails.high?.url ?? thumbnails.default?.url ?? "";

      out.push({
        id: videoId,
        title: decodeEntities(snippet.title ?? "Untitled"),
        channelId: CHANNEL_BY_YOUTUBE_ID.get(snippet.channelId ?? "") ?? "other",
        channelTitle: snippet.channelTitle ?? "YouTube",
        thumbnail,
        published: snippet.publishedAt ?? new Date().toISOString(),
        url: `https://www.youtube.com/watch?v=${videoId}`,
        scope,
        simulated: false,
      });
    }

    return out;
  }
}

/** YouTube returns HTML entities in titles. */
function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/* -------------------------------------------------------------------------- */
/* Selection                                                                  */
/* -------------------------------------------------------------------------- */

export function getVideoProvider(): VideoProvider {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (key) return new YouTubeVideoProvider(key);
  return new MockVideoProvider();
}

export async function getVideos(query: VideoQuery): Promise<VideoItem[]> {
  const provider = getVideoProvider();
  try {
    const results = await provider.search(query);
    // If a live search comes back empty, mock cards beat an empty rail.
    if (!results.length && !provider.simulated) return new MockVideoProvider().search(query);
    return results;
  } catch {
    return new MockVideoProvider().search(query);
  }
}
