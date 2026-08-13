"use client";

import { LEAGUES, FILTER_TABS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { GamesFilter, League, Profile } from "@/lib/types";

/**
 * "Where the app opens."
 *
 * The single biggest lever on clicks-to-target: if the app opens on the slate
 * you actually want, the cost of getting there is zero taps instead of two or
 * three. Two independent axes — which league, and which games within it — cover
 * all four landing choices: a specific league, my teams, my leagues, or all.
 */
export function OpeningViewSettings({
  profile,
  onChange,
  disabled,
}: {
  profile: Profile | null;
  onChange: (updates: Partial<Profile>) => void;
  disabled?: boolean;
}) {
  const league = profile?.default_league ?? "all";
  const filter = profile?.default_filter ?? "all";
  const preferred = profile?.preferred_leagues ?? [];

  const leagueOptions: { value: League | "all"; label: string }[] = [
    { value: "all", label: "All" },
    ...LEAGUES,
  ];

  function togglePreferredLeague(value: League) {
    const next = preferred.includes(value)
      ? preferred.filter((item) => item !== value)
      : [...preferred, value];
    onChange({ preferred_leagues: next });
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white/[0.05] p-4 md:p-5">
      <div>
        <h2 className="font-medium">Opening view</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          What you see when you open the app.
        </p>
      </div>

      <Field label="League">
        <ChipRow>
          {leagueOptions.map((option) => (
            <Chip
              key={option.value}
              active={league === option.value}
              disabled={disabled}
              onClick={() => onChange({ default_league: option.value })}
            >
              {option.label}
            </Chip>
          ))}
        </ChipRow>
      </Field>

      <Field label="Games">
        <ChipRow>
          {FILTER_TABS.map((option) => (
            <Chip
              key={option.value}
              active={filter === option.value}
              disabled={disabled}
              onClick={() =>
                onChange({ default_filter: option.value as GamesFilter })
              }
            >
              {option.label}
            </Chip>
          ))}
        </ChipRow>
      </Field>

      {/* Only relevant once "My Leagues" is a possible landing scope. */}
      <Field
        label="My leagues"
        hint={
          preferred.length === 0
            ? "None selected — My Leagues will show everything."
            : undefined
        }
      >
        <ChipRow>
          {LEAGUES.map((option) => (
            <Chip
              key={option.value}
              active={preferred.includes(option.value)}
              disabled={disabled}
              onClick={() => togglePreferredLeague(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </ChipRow>
      </Field>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ChipRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-1.5">{children}</div>;
}

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "min-h-[44px] rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50",
        "active:scale-[0.97]",
        active
          ? "bg-white text-black"
          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}
