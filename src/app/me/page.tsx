"use client";

import Link from "next/link";
import { usePreferences } from "@/components/PreferencesProvider";
import { StarIcon } from "@/components/icons";
import { LEAGUES_BY_SPORT } from "@/lib/leagues";
import { formatDayLabel } from "@/lib/format";

/**
 * Preferences.
 *
 * The league picker here is what the All feed reads from — it decides which
 * leagues get fetched server-side, so this screen is effectively the app's
 * main control surface, not a settings afterthought.
 */
export default function MePage() {
  const { prefs, toggleLeague, toggleTeam, toggleWatch, setShowOdds, setFinalsLast, syncing } =
    usePreferences();

  return (
    <main>
      <header className="flex items-baseline justify-between px-4 pb-2 pt-3">
        <div>
          <h1 className="text-[26px] font-bold leading-none tracking-tight text-[var(--color-text)]">
            Me
          </h1>
          <p className="mt-1 text-[12px] text-[var(--color-faint)]">
            What shows up in your All feed
          </p>
        </div>
        {syncing ? (
          <span className="text-[11px] text-[var(--color-faint)]">Updating…</span>
        ) : null}
      </header>

      <section className="px-4 pt-3">
        <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
          Leagues
        </h2>

        {LEAGUES_BY_SPORT.map((group) => (
          <div key={group.sport} className="pb-3">
            <p className="pb-1.5 text-[11.5px] font-semibold text-[var(--color-faint)]">
              {group.sport}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {group.leagues.map((league) => {
                const active = prefs.leagues.includes(league.id);
                const isLast = active && prefs.leagues.length === 1;

                return (
                  <button
                    key={league.id}
                    type="button"
                    onClick={() => toggleLeague(league.id)}
                    aria-pressed={active}
                    disabled={isLast}
                    title={isLast ? "Keep at least one league" : undefined}
                    className={`rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors disabled:opacity-60 ${
                      active ? "" : "bg-[var(--color-surface-2)] text-[var(--color-muted)]"
                    }`}
                    style={active ? { background: league.accent, color: "#fff" } : undefined}
                  >
                    {league.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="px-4 pt-2">
        <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
          Followed teams
        </h2>

        {prefs.teams.length ? (
          <ul className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)]">
            {prefs.teams.map((team) => (
              <li
                key={`${team.league}-${team.teamId}`}
                className="flex items-center gap-3 border-b border-[var(--color-line-soft)] bg-[var(--color-surface)] px-3.5 py-2.5 last:border-0"
              >
                <Link
                  href={`/team/${team.league}/${team.teamId}`}
                  className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--color-text)]"
                >
                  {team.displayName}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleTeam(team)}
                  aria-label={`Unfollow ${team.displayName}`}
                  className="text-[var(--color-warn)]"
                >
                  <StarIcon className="h-[18px] w-[18px]" filled />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-line)] px-4 py-5 text-center text-[13px] text-[var(--color-faint)]">
            Tap Follow on a game card to pin a team to the top of your feed.
          </p>
        )}
      </section>

      <section className="px-4 pt-5">
        <div className="flex items-baseline justify-between gap-2 pb-2">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
            Watching
          </h2>
          {prefs.watching.length ? (
            <Link
              href="/?view=watching"
              className="text-[12px] font-semibold text-[var(--color-accent)]"
            >
              View all
            </Link>
          ) : null}
        </div>

        {prefs.watching.length ? (
          <ul className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)]">
            {prefs.watching.map((game) => (
              <li
                key={`${game.league}-${game.eventId}`}
                className="flex items-center gap-3 border-b border-[var(--color-line-soft)] bg-[var(--color-surface)] px-3.5 py-2.5 last:border-0"
              >
                <Link href={`/game/${game.league}/${game.eventId}`} className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-[var(--color-text)]">
                    {game.shortName}
                  </span>
                  <span className="block text-[11px] text-[var(--color-faint)]">
                    {formatDayLabel(game.startsAt)}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => toggleWatch(game)}
                  aria-label={`Stop watching ${game.shortName}`}
                  className="text-[var(--color-warn)]"
                >
                  <StarIcon className="h-[18px] w-[18px]" filled />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-line)] px-4 py-5 text-center text-[13px] text-[var(--color-faint)]">
            Star any game to track it once. It drops off after the game.
          </p>
        )}
      </section>

      <section className="px-4 pt-5">
        <h2 className="pb-2 text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
          Display
        </h2>
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-line-soft)]">
          <ToggleRow
            label="Show betting lines"
            hint="Spread and total on every card"
            checked={prefs.showOdds}
            onChange={setShowOdds}
          />
          <ToggleRow
            label="Group by status"
            hint="Live first, then upcoming, then finals"
            checked={prefs.finalsLast}
            onChange={setFinalsLast}
          />
        </div>
      </section>

      <section className="px-4 pt-5">
        <div className="rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="text-[12.5px] font-semibold text-[var(--color-text)]">Data sources</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--color-muted)]">
            Scores, stats and news come from ESPN&apos;s public endpoints. Betting lines and video
            are simulated until an Odds API and YouTube key are configured — anything simulated is
            labelled <span className="font-semibold text-[var(--color-warn)]">SIM</span>.
          </p>
        </div>
      </section>

      <div className="h-8" />
    </main>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-[var(--color-line-soft)] bg-[var(--color-surface)] px-3.5 py-3 last:border-0">
      <span className="min-w-0">
        <span className="block text-[13.5px] font-medium text-[var(--color-text)]">{label}</span>
        <span className="block text-[11.5px] text-[var(--color-faint)]">{hint}</span>
      </span>

      <span className="relative shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span className="block h-6 w-10 rounded-full bg-[var(--color-surface-3)] transition-colors peer-checked:bg-[var(--color-live)]" />
        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
