import "server-only";
import { cookies } from "next/headers";
import { parsePreferences, PREFS_COOKIE } from "./prefs";
import type { Preferences } from "./types";

/**
 * Server-side preference access.
 *
 * Kept separate from ./prefs.ts so that client components can import the cookie
 * name and serializer without dragging `next/headers` into a client bundle.
 */
export async function readPreferences(): Promise<Preferences> {
  const store = await cookies();
  return parsePreferences(store.get(PREFS_COOKIE)?.value);
}
