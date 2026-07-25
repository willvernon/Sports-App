const PREFIX = "sports-mvp:";

const memory = new Map<string, string>();

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const full = PREFIX + key;
    const raw = canUseStorage()
      ? localStorage.getItem(full)
      : memory.get(full) ?? null;
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): void {
  const full = PREFIX + key;
  const serialized = JSON.stringify(value);
  if (canUseStorage()) {
    localStorage.setItem(full, serialized);
  }
  memory.set(full, serialized);
}
