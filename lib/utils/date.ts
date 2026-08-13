/**
 * Timezone-aware date utilities
 * Fixes the issue where UTC dates cause "today" to show incorrectly
 */

/**
 * Get the current date in YYYY-MM-DD format for a specific timezone
 * @param timezone - IANA timezone string (e.g., 'America/New_York'). Defaults to browser timezone.
 * @returns Date string in YYYY-MM-DD format
 */
export function getLocalDate(timezone?: string): string {
  const now = new Date();

  if (!timezone) {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    const parts = formatter.formatToParts(now);
    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    return `${year}-${month}-${day}`;
  } catch {
    return getLocalDate();
  }
}

/**
 * Format a date string with relative labels (Today, Tomorrow, Yesterday)
 * @param dateStr - Date string in YYYY-MM-DD format
 * @param timezone - IANA timezone string. Defaults to browser timezone.
 * @returns Formatted date label
 */
export function formatDateLabel(dateStr: string, timezone?: string): string {
  const today = getLocalDate(timezone);

  if (dateStr === today) {
    return "Today";
  }

  const tomorrow = addDays(today, 1);
  if (dateStr === tomorrow) {
    return "Tomorrow";
  }

  const yesterday = addDays(today, -1);
  if (dateStr === yesterday) {
    return "Yesterday";
  }

  // Format calendar day in the same timezone used for "today" labels.
  // Parse as noon UTC so the civil date never slips when converted to TZ.
  const date = new Date(`${dateStr}T12:00:00Z`);
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || undefined,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    const dayOfWeek = date.toLocaleDateString("en-US", { weekday: "short" });
    const month = date.toLocaleDateString("en-US", { month: "short" });
    const day = date.getUTCDate();
    return `${dayOfWeek}, ${month} ${day}`;
  }
}

/**
 * Generate a range of dates in YYYY-MM-DD format
 * @param startDays - Number of days before today (negative for past dates)
 * @param endDays - Number of days after today (positive for future dates)
 * @param timezone - IANA timezone string. Defaults to browser timezone.
 * @returns Array of date strings
 */
export function generateDateRange(
  startDays: number,
  endDays: number,
  timezone?: string
): string[] {
  const today = getLocalDate(timezone);
  const dates: string[] = [];

  // Add past dates
  for (let i = startDays; i < 0; i++) {
    dates.push(addDays(today, i));
  }

  // Add today
  dates.push(today);

  // Add future dates
  for (let i = 1; i <= endDays; i++) {
    dates.push(addDays(today, i));
  }

  return dates;
}

/**
 * Add days to a date string
 * @param dateStr - Date string in YYYY-MM-DD format
 * @param days - Number of days to add (negative to subtract)
 * @returns New date string in YYYY-MM-DD format
 */
export function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr + "T00:00:00");
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Parse a date string and return a Date object at midnight local time
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns Date object
 */
export function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr + "T00:00:00");
}

/**
 * Get the difference in days between two date strings
 * @param date1 - First date string in YYYY-MM-DD format
 * @param date2 - Second date string in YYYY-MM-DD format
 * @returns Number of days difference (positive if date1 is after date2)
 */
export function daysDifference(date1: string, date2: string): number {
  const d1 = parseLocalDate(date1);
  const d2 = parseLocalDate(date2);
  const diffTime = d1.getTime() - d2.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calendar day (YYYY-MM-DD) for an instant in a given timezone.
 * Avoids UTC split bugs (8pm ET game landing on the next UTC date).
 */
export function localDayKey(iso: string, timezone?: string): string {
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return iso.slice(0, 10);
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(d);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    if (y && m && day) return `${y}-${m}-${day}`;
  } catch {
    // fall through
  }
  return iso.slice(0, 10);
}

/** Group games under local calendar days, preserving sort order within each day. */
export function groupGamesByLocalDay<T extends { scheduled_date: string }>(
  games: T[],
  timezone?: string
): Array<{ date: string; games: T[] }> {
  const map = new Map<string, T[]>();
  for (const game of games) {
    const key = localDayKey(game.scheduled_date, timezone);
    const list = map.get(key);
    if (list) list.push(game);
    else map.set(key, [game]);
  }
  // Map insertion follows first-seen order; games should already be time-sorted.
  return Array.from(map.entries()).map(([date, dayGames]) => ({
    date,
    games: dayGames,
  }));
}

/**
 * Common timezone options for the US
 */
export const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Phoenix", label: "Arizona Time (MST)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "America/Anchorage", label: "Alaska Time (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii Time (HST)" },
] as const;

const TIMEZONE_RE = /^[A-Za-z0-9_+\-/]+$/;

/** Drop obviously invalid IANA strings before they hit Intl. */
export function sanitizeTimezone(
  timezone?: string | null
): string | undefined {
  if (!timezone) return undefined;
  const trimmed = timezone.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 64 ||
    !TIMEZONE_RE.test(trimmed)
  ) {
    return undefined;
  }
  return trimmed;
}
