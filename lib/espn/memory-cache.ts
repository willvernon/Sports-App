/**
 * Process-local TTL cache for ESPN responses.
 * Falls back gracefully when Redis isn't wired; never blocks the user path.
 */

type Entry<T> = {
  value: T;
  expiresAt: number;
};

const store = new Map<string, Entry<unknown>>();
let writes = 0;

export function memoryGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function memorySet<T>(key: string, value: T, ttlSeconds: number): void {
  if (ttlSeconds <= 0) return;
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  if (++writes % 32 === 0) memorySweep();
}

export function memoryDel(key: string): void {
  store.delete(key);
}

/** Drop expired entries occasionally so the map doesn't grow forever. */
export function memorySweep(): void {
  const now = Date.now();
  for (const [key, entry] of Array.from(store.entries())) {
    if (now > entry.expiresAt) store.delete(key);
  }
}
