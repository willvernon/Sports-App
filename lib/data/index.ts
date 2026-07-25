import type { SportsDataProvider } from "@/lib/data/provider";
import { mockProvider } from "@/lib/data/mock/provider";

/** Swap implementations later via env (e.g. DATA_PROVIDER=pipeline). */
export function getProvider(): SportsDataProvider {
  return mockProvider;
}

export type { SportsDataProvider } from "@/lib/data/provider";
export type {
  CreateBetInput,
  UpdateBetInput,
  GetGamesParams,
} from "@/lib/data/provider";
