/**
 * Thin fetch layer over ESPN's public JSON endpoints.
 *
 * These endpoints are undocumented but long-stable and need no API key. Because
 * they are undocumented we treat every response as untrusted shape: callers get
 * `unknown`, and the normalizers in ./normalize.ts pick fields out defensively.
 *
 * When a request fails — offline, rate limited, blocked by a network policy —
 * `fetchEspn` throws `EspnUnavailableError` and the callers in ./index.ts fall
 * back to bundled fixtures so the UI still renders something coherent.
 */

export const SITE_API = "https://site.api.espn.com/apis/site/v2/sports";
export const SITE_V2 = "https://site.api.espn.com/apis/v2/sports";
export const WEB_API = "https://site.web.api.espn.com/apis/common/v3";

export type DataMode = "auto" | "live" | "fixture";

export function dataMode(): DataMode {
  const raw = process.env.SPORTS_DATA_MODE?.toLowerCase();
  if (raw === "live" || raw === "fixture" || raw === "auto") return raw;
  return "auto";
}

export class EspnUnavailableError extends Error {
  constructor(
    message: string,
    readonly url: string,
  ) {
    super(message);
    this.name = "EspnUnavailableError";
  }
}

const DEFAULT_TIMEOUT_MS = 6_000;

interface FetchOptions {
  /** Seconds Next.js should cache this response for. */
  revalidate?: number;
  timeoutMs?: number;
}

export async function fetchEspn(url: string, options: FetchOptions = {}): Promise<unknown> {
  const { revalidate = 30, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: "application/json",
        // ESPN 403s some datacenter user agents that send no UA at all.
        "user-agent": "Mozilla/5.0 (compatible; SportsApp/0.1)",
      },
      next: { revalidate },
    });

    if (!response.ok) {
      throw new EspnUnavailableError(`ESPN responded ${response.status}`, url);
    }

    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof EspnUnavailableError) throw error;
    const reason = error instanceof Error ? error.message : "unknown error";
    throw new EspnUnavailableError(`ESPN request failed: ${reason}`, url);
  } finally {
    clearTimeout(timer);
  }
}

/* -------------------------------------------------------------------------- */
/* Safe accessors                                                             */
/* -------------------------------------------------------------------------- */
/* ESPN payloads are deeply nested and inconsistently populated between        */
/* leagues (golf in particular diverges). These keep the normalizers readable  */
/* without a schema library.                                                   */

export type Json = Record<string, unknown>;

export function obj(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {};
}

export function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return fallback;
}

export function num(value: unknown): number | undefined {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return undefined;
}

export function bool(value: unknown): boolean {
  return value === true;
}

/** Walk a dotted path, tolerating missing links: `get(x, "a.b.0.c")`. */
export function dig(source: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    if (Array.isArray(acc)) {
      const index = Number(key);
      return Number.isNaN(index) ? undefined : acc[index];
    }
    if (typeof acc === "object") return (acc as Json)[key];
    return undefined;
  }, source);
}
