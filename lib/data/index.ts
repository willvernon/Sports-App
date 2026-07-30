import type { SportsDataProvider } from "@/lib/data/provider";
import { mockProvider } from "@/lib/data/mock/provider";
import { liveProvider } from "@/lib/data/live/provider";

export type DataProviderMode = "mock" | "espn" | "live";

/**
 * Provider selection.
 *
 * - `espn` / `live` (default): real scoreboard + teams via ESPN; user data local
 * - `mock`: full offline fixture set for UI work without network
 *
 * Set NEXT_PUBLIC_DATA_PROVIDER=mock to force fixtures.
 */
export function getProviderMode(): DataProviderMode {
  const raw = (
    process.env.NEXT_PUBLIC_DATA_PROVIDER ||
    process.env.DATA_PROVIDER ||
    "espn"
  )
    .toLowerCase()
    .trim();

  if (raw === "mock") return "mock";
  if (raw === "pipeline") return "espn"; // alias from older docs
  if (raw === "live" || raw === "espn") return "espn";
  return "espn";
}

export function getProvider(): SportsDataProvider {
  return getProviderMode() === "mock" ? mockProvider : liveProvider;
}

export type { SportsDataProvider } from "@/lib/data/provider";
export type {
  CreateBetInput,
  UpdateBetInput,
  GetGamesParams,
} from "@/lib/data/provider";
