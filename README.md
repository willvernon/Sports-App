# Sports App

A mobile-first sports tracker built around one idea: **everything you follow, in one feed, with the fewest possible taps to anything you'd want next.**

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind v4, installable as a PWA.

---

## The UX model

**Three depths, and only the third leaves the feed.**

| Taps | What you get |
| --- | --- |
| 0 | Score, clock, network, and the headline betting line, on the card face |
| 1 | Expand in place — full spread/total/moneyline, leaders, last play, quick actions |
| 1 | Tap the score line instead — the full game breakdown |

Expanding never navigates, so you can scan a whole slate's odds without losing your scroll position.

**The All button.** `/` merges every league you follow into one slate, ordered by urgency: live first, then upcoming by kickoff, then finals newest-first. Games involving a followed team pin to the top. League chips filter the already-loaded slate client-side, so switching is instant with no network round trip.

**Everything is one tap from the tab bar.** All · Scores · Search · Watch · Me. Search gets its own tab rather than hiding behind a header icon — it's the fastest route to a player or team, so it shouldn't cost an extra hop.

**The game page is one scroll, not nested tabs.** A sticky segment nav jumps to Overview / Leaderboard / Odds / Stats / Plays / News / Watch. Sections with no data for that sport (no play-by-play in golf, no box score before tip) drop out of the nav entirely rather than rendering empty shells.

**Video is scoped and filterable.** Every game and team page carries a video rail with a **This game / This team** toggle and multi-select channel filters for **Pat McAfee**, **ESPN**, and **Barstool**. The same component powers the Watch tab, where subjects come from your followed teams and today's slate.

---

## Leagues

Eleven, all config-driven from `src/lib/leagues.ts`:

NFL · NBA · WNBA · MLB · NHL · NCAAF · NCAAB · **PGA Tour** · EPL · UCL · MLS

Adding a league is a one-entry change to that registry — every screen reads from it.

Golf is the interesting case. It's leaderboard-shaped, not head-to-head, so the domain model carries two event shapes:

```ts
type SportEvent = MatchEvent | FieldEvent;   // two competitors | a leaderboard
```

Both flow through the same feed, the same favourite button and the same video rail. `LEAGUES[id].shape` decides which card body and detail layout renders.

---

## Data

| Feed | Source | Key needed |
| --- | --- | --- |
| Scores, stats, news, standings, teams, players, search | ESPN public JSON endpoints | No |
| Betting lines | [The Odds API](https://the-odds-api.com) | `ODDS_API_KEY` |
| Video | YouTube Data API v3 | `YOUTUBE_API_KEY` |

Odds and video sit behind provider interfaces (`src/lib/odds`, `src/lib/video`) with a deterministic mock implementation and a real one. Drop a key into `.env.local` and the real provider takes over — no other code changes.

**Simulated data is always labelled.** Mock lines and clips carry `simulated: true`, and the UI renders a `SIM` tag wherever they appear. Money decisions get made off betting lines; unlabelled invented numbers would be genuinely misleading, so that labelling isn't optional.

### Live vs fixtures

`SPORTS_DATA_MODE` controls the policy:

- `auto` *(default)* — try live ESPN, fall back to bundled fixtures on failure
- `live` — live only; surface the error if ESPN is unreachable
- `fixture` — never touch the network (useful for UI work and deterministic screenshots)

Fixtures are generated deterministically from a seeded PRNG, so the same event id always produces the same score, odds and box score. Server and client renders agree, and the slate doesn't reshuffle on every refresh.

> **Note on the ESPN integration.** It was written against ESPN's documented-by-convention response shapes but **has not been exercised against the live API** — the environment it was built in blocks `site.api.espn.com` at the network layer. The normalizers are written defensively (every field access tolerates absence, and a shape mismatch degrades one section rather than crashing the page), and `auto` mode falls back to fixtures if a call fails. Still, the first run against real ESPN traffic is the real test — expect to tune field paths in `src/lib/espn/normalize.ts`, and use `SPORTS_DATA_MODE=live` to surface failures instead of hiding them behind fixtures.

---

## Getting started

```bash
npm install
cp .env.example .env.local     # optional: add ODDS_API_KEY / YOUTUBE_API_KEY
npm run dev
```

Open http://localhost:3000 — best viewed at a phone viewport, or installed to your home screen.

```bash
npm run build        # production build
npm run typecheck    # tsc --noEmit
SPORTS_DATA_MODE=fixture npm run dev    # offline, deterministic
```

---

## Layout

```
src/
  app/
    page.tsx                      All feed
    scores/                       Single-league scoreboard + standings
    search/                       Instant universal search
    watch/                        Video hub
    me/                           Preferences (drives the All feed)
    game/[league]/[id]/           Full game breakdown
    team/[league]/[id]/
    player/[league]/[id]/
    api/search · api/video        Server routes (keep API keys server-side)
  lib/
    types.ts                      Normalized domain model
    leagues.ts                    League registry — the one place to add a league
    espn/                         Live adapter: client, normalizers, public API
    fixtures/                     Deterministic sample data
    odds/                         Provider interface + mock + The Odds API
    video/                        Provider interface + mock + YouTube
    prefs.ts / prefs.server.ts    Cookie-backed preferences
  components/                     UI
```

**Why preferences live in a cookie.** The All feed is server-rendered, and the server needs to know which leagues to fetch *before* it renders. A cookie means we fetch exactly your leagues on the first pass — no flash of the wrong slate, and no fetching all eleven leagues just in case. `PreferencesProvider` updates local state immediately (so chips feel instant) then calls `router.refresh()` to re-render the slate.

---

## Verified

Driven in a real mobile Chromium viewport (393×852, 2x DPR) against a production build:

- All feed renders a 19-game cross-league slate; no horizontal body overflow
- Expanding a card reveals odds/leaders without navigating
- League chips filter correctly; "All" restores
- Game detail renders 7 section-nav targets; golf detail renders a 31-row leaderboard
- Video scope toggle and McAfee/ESPN/Barstool channel filters both re-query and re-render
- Search → player page → team page navigation
- Preference changes persist to the cookie and change the server-rendered feed
- No console or page errors on any screen

---

## Not built yet

- **Push notifications** for game start / close games / final scores — the natural next feature, needs a service worker and a push service
- **Offline caching** — the manifest is there, but there's no service worker yet, so it installs without working offline
- **Live auto-refresh** — scores are cached for 20s server-side but the client doesn't poll; live games need a refresh or revisit
- **Player search beyond fixtures in offline mode** — fixture search only covers the sample rosters; live ESPN search covers everyone
