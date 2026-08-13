"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { FavoriteTeamsSheet } from "@/components/profile/FavoriteTeamsSheet";
import { OpeningViewSettings } from "@/components/profile/OpeningViewSettings";
import { useProfile } from "@/lib/hooks/useProfile";
import { US_TIMEZONES } from "@/lib/utils/date";
import { User, Heart, ChevronRight, Clock } from "lucide-react";

export default function ProfilePage() {
  const { profile, loading, error, updateProfile, updateFavoriteTeams } =
    useProfile();
  const [showFavoriteTeams, setShowFavoriteTeams] = useState(false);
  const [showTimezoneSelector, setShowTimezoneSelector] = useState(false);

  const handleSaveFavoriteTeams = async (teamIds: string[]) => {
    await updateFavoriteTeams(teamIds);
  };

  const handleTimezoneChange = async (timezone: string) => {
    await updateProfile({ timezone });
    setShowTimezoneSelector(false);
  };

  useEffect(() => {
    if (!showTimezoneSelector) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowTimezoneSelector(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showTimezoneSelector]);

  const favoriteTeamsCount = profile?.favorite_teams?.length || 0;
  const currentTimezone =
    profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const currentTimezoneLabel =
    US_TIMEZONES.find((tz) => tz.value === currentTimezone)?.label ||
    currentTimezone;

  return (
    <>
      <AppShell width="wide" className="max-w-3xl">
        <h1 className="mb-6 text-2xl font-bold md:text-3xl">Profile</h1>

        {error && (
          <div className="mb-4 rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-muted-foreground">
            Couldn’t load profile preferences. Using device defaults.
          </div>
        )}

        <div className="space-y-4">
          <div className="rounded-2xl bg-white/[0.05] p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                <User className="h-8 w-8 text-foreground" />
              </div>
              <div className="flex-1">
                <div className="text-lg font-semibold">Local Profile</div>
                <div className="text-sm text-muted-foreground">
                  Data stored on this device
                </div>
              </div>
            </div>
          </div>

          <OpeningViewSettings
            profile={profile}
            onChange={(updates) => void updateProfile(updates)}
            disabled={loading}
          />

          <div className="divide-y divide-white/10 overflow-hidden rounded-2xl bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setShowFavoriteTeams(true)}
              className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-white/5"
              disabled={loading}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <Heart className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Favorite Teams</div>
                <div className="text-sm text-muted-foreground">
                  {favoriteTeamsCount} selected
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={() => setShowTimezoneSelector(true)}
              className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-white/5"
              disabled={loading}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <Clock className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Timezone</div>
                <div className="text-sm text-muted-foreground">
                  {currentTimezoneLabel}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
        </div>
      </AppShell>

      <FavoriteTeamsSheet
        open={showFavoriteTeams}
        onOpenChange={setShowFavoriteTeams}
        selectedTeamIds={profile?.favorite_teams || []}
        onSave={handleSaveFavoriteTeams}
      />

      {showTimezoneSelector && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 md:items-center"
          role="presentation"
          onClick={() => setShowTimezoneSelector(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="timezone-title"
            className="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-2xl bg-zinc-900 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="timezone-title" className="mb-3 text-lg font-semibold">
              Timezone
            </h2>
            <div className="space-y-1">
              {US_TIMEZONES.map((tz) => (
                <button
                  key={tz.value}
                  type="button"
                  onClick={() => handleTimezoneChange(tz.value)}
                  className="flex min-h-[44px] w-full items-center rounded-xl px-3 text-left text-sm hover:bg-white/5"
                >
                  {tz.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-3 w-full rounded-xl py-3 text-sm text-muted-foreground"
              onClick={() => setShowTimezoneSelector(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
