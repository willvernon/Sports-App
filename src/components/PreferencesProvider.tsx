"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { PREFS_COOKIE, serializePreferences } from "@/lib/prefs";
import type { FavoriteTeam, LeagueId, Preferences } from "@/lib/types";

interface PreferencesContextValue {
  prefs: Preferences;
  /** True while the server is re-rendering the feed after a change. */
  syncing: boolean;
  toggleLeague: (league: LeagueId) => void;
  setLeagues: (leagues: LeagueId[]) => void;
  toggleTeam: (team: FavoriteTeam) => void;
  isFavoriteTeam: (league: LeagueId, teamId: string) => boolean;
  setShowOdds: (value: boolean) => void;
  setFinalsLast: (value: boolean) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function persist(prefs: Preferences) {
  // One year, lax — this is a personalisation cookie, not a session token.
  document.cookie = `${PREFS_COOKIE}=${serializePreferences(prefs)}; path=/; max-age=31536000; samesite=lax`;
}

export function PreferencesProvider({
  initial,
  children,
}: {
  initial: Preferences;
  children: ReactNode;
}) {
  const [prefs, setPrefs] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  /**
   * Every change writes the cookie then asks the server to re-render. The local
   * state updates immediately so chips feel instant while the slate catches up.
   */
  const commit = useCallback(
    (next: Preferences) => {
      setPrefs(next);
      persist(next);
      startTransition(() => router.refresh());
    },
    [router],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      prefs,
      syncing: isPending,

      toggleLeague: (league) => {
        const has = prefs.leagues.includes(league);
        // Never let the user empty the feed entirely.
        if (has && prefs.leagues.length === 1) return;
        commit({
          ...prefs,
          leagues: has
            ? prefs.leagues.filter((id) => id !== league)
            : [...prefs.leagues, league],
        });
      },

      setLeagues: (leagues) => commit({ ...prefs, leagues }),

      toggleTeam: (team) => {
        const exists = prefs.teams.some(
          (t) => t.teamId === team.teamId && t.league === team.league,
        );
        commit({
          ...prefs,
          teams: exists
            ? prefs.teams.filter((t) => !(t.teamId === team.teamId && t.league === team.league))
            : [...prefs.teams, team],
        });
      },

      isFavoriteTeam: (league, teamId) =>
        prefs.teams.some((t) => t.league === league && t.teamId === teamId),

      setShowOdds: (showOdds) => commit({ ...prefs, showOdds }),
      setFinalsLast: (finalsLast) => commit({ ...prefs, finalsLast }),
    }),
    [prefs, isPending, commit],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used inside PreferencesProvider");
  return context;
}
