/**
 * Redis cache stub — Upstash package removed with mock-data MVP.
 * Re-wire when pipeline caching returns.
 */

type RedisLike = {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: unknown, opts?: { ex?: number }) => Promise<unknown>;
  del: (key: string) => Promise<unknown>;
};

let redis: RedisLike | null = null;

export function getRedisClient(): RedisLike | null {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    return null;
  }

  // Package not installed in mock MVP — keep API shape, no-op client.
  if (!redis) {
    redis = {
      async get() {
        return null;
      },
      async set() {
        return "OK";
      },
      async del() {
        return 0;
      },
    };
  }

  return redis;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    return (await client.get(key)) as T | null;
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds?: number
): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    if (ttlSeconds) {
      await client.set(key, value, { ex: ttlSeconds });
    } else {
      await client.set(key, value);
    }
  } catch {
    // ignore cache failures
  }
}

export async function cacheDel(key: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.del(key);
  } catch {
    // ignore
  }
}
