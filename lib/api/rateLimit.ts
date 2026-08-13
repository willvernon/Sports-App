import { NextRequest, NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let ops = 0;

export function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim().slice(0, 64) || "anon";
  }
  return request.headers.get("x-real-ip")?.slice(0, 64) || "anon";
}

/** Sliding fixed-window limiter. Returns false when the caller should 429. */
export function allowRequest(
  key: string,
  limit: number,
  windowMs = 60_000
): boolean {
  if (++ops % 64 === 0) {
    const now = Date.now();
    for (const [k, bucket] of Array.from(buckets.entries())) {
      if (now > bucket.resetAt) buckets.delete(k);
    }
  }

  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function rateLimitResponse(): NextResponse {
  return NextResponse.json(
    { error: "Too many requests" },
    { status: 429, headers: { "Retry-After": "60" } }
  );
}
