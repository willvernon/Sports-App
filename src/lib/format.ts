import type { SportEvent } from "./types";
import { isMatch } from "./types";

/** American odds always carry an explicit sign: -110, +145. */
export function formatAmerican(price?: number): string {
  if (price === undefined || price === null || Number.isNaN(price)) return "—";
  return price > 0 ? `+${price}` : `${price}`;
}

/** Spreads show a sign too, and "PK" at zero. */
export function formatSpread(line?: number): string {
  if (line === undefined || line === null || Number.isNaN(line)) return "—";
  if (line === 0) return "PK";
  return line > 0 ? `+${line}` : `${line}`;
}

export function formatTotal(points?: number): string {
  if (points === undefined || points === null || Number.isNaN(points)) return "—";
  return points.toFixed(1).replace(/\.0$/, "");
}

/** Moneyline -> implied probability, with the vig still baked in. */
export function impliedProbability(price?: number): number | undefined {
  if (price === undefined || price === null || Number.isNaN(price)) return undefined;
  return price > 0 ? 100 / (price + 100) : -price / (-price + 100);
}

export function formatViews(views?: number): string {
  if (!views) return "";
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, "")}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(0)}K views`;
  return `${views} views`;
}

/** "3m", "4h", "2d" — compact enough for a card corner. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w`;
  return `${Math.round(days / 30)}mo`;
}

export function formatTipoff(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatDayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(date) - startOfDay(today)) / 86_400_000);
  if (dayDiff === 0) return "Today";
  if (dayDiff === 1) return "Tomorrow";
  if (dayDiff === -1) return "Yesterday";
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

/** YYYYMMDD, the format ESPN's scoreboard `dates` param expects. */
export function espnDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}${m}${d}`;
}

/**
 * Feed ordering: live first (most urgent), then upcoming by kickoff, then
 * finals newest-first. Within live games, the ones closest to ending float up.
 */
export function feedSortValue(event: SportEvent): number {
  const start = new Date(event.status.startsAt).getTime() || 0;
  switch (event.status.state) {
    case "live":
      return -2_000_000_000 + start / 1_000_000;
    case "pre":
      return start / 1_000_000;
    case "postponed":
      return 1_000_000_000 + start / 1_000_000;
    case "final":
    default:
      return 2_000_000_000 - start / 1_000_000;
  }
}

/** "Chiefs @ Bills" / "Round 2 · TPC Sawgrass" */
export function eventTitle(event: SportEvent): string {
  if (isMatch(event)) {
    const away = event.competitors.find((c) => c.homeAway === "away");
    const home = event.competitors.find((c) => c.homeAway === "home");
    if (away && home) return `${away.team.name} @ ${home.team.name}`;
  }
  return event.shortName || event.name;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Tailwind can't take a runtime hex, so inline styles get a safe fallback. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
