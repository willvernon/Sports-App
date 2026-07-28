# Sports App

**The hypercar of sports apps.** A sports tracker for people who actually follow sports — every game, line, stat and matchup you care about, with the fewest possible clicks between you and the thing you opened the app to see.

This document is the product north star. If you are an AI agent or a new contributor picking this up, **read this file first** — it describes both the vision and the honest current state, which are not the same thing.

---

## 1. The vision, in the owner's words

> The only two apps I like are Apple's Sports app, and the sports app called Real. Everything else sucks — and those two aren't great either.

> I want to make the best possible user experience for tracking all things sports in a super intuitive way.

### The three biggest goals, in priority order

1. **Minimize clicks to target.** Opening the app should already show you what you wanted. You should never have to keep clicking and toggling through sections and pages if good information layout could have shown it to you at once.
2. **Show everything the user wants and none of the crap they don't care about.**
3. **Design the UI to show the professionalism and sleekness of the app** — the reaction should be *"wow, this is the hypercar of sports apps."*

### Hard design rules

- **Do not make it look gamified, like a sports gambling app.** Those apps are usually poorly designed for user experience. This is a scoreboard that happens to know the betting market — not a sportsbook.
- **Use the full space of the desktop or mobile screen in a smart way.** A 672px column on a 2560px monitor is a failure.
- **It must be excellent on mobile and on desktop.** Mobile came first historically; desktop is not an afterthought.

---

## 2. Product requirements

### 2.1 Landing / home

- Open the app and **land directly on the scores/game cards**, in the scope set in preferences: **a specific league, my teams, my leagues, or all**.
- Nothing should push the games below the fold. The slate is the point of the app.

### 2.2 The game card — everything at a glance

A card should answer, without a tap:

- Game time
- Location
- **Weather**
- Streaming / TV channel
- Betting lines: **spreads and totals**
- **Who's the favorite**
- **What percentage of the bets or money is on which team**
- Home vs away, marked with `@` (AWAY @ HOME)

### 2.3 Search — the second biggest priority

Fast search for **players, teams, or games — past and future**.

### 2.4 Game detail — click a card, get everything

> All the info a person may want to see.

- Main comparisons of the two teams
- Recent records and performances
- Players and their recent performances — the **top 3 most important betting-prop stats for that position** (completions, yards, TDs, etc.)
- **Full breakdown of team identity**: what kind of offense/defense they are, how well they play against teams *like* their opponent, and how they perform against **top-5 / top-10 offenses or defenses** when that's what the opponent is

### 2.5 Team page

- **Offense and Defense prominently at the top.**
  - Offense: PPG, PYDS, RUYDS, TOP, YPP, TO
  - Defense: OPPG, OPYDS, ORUYDS, OTD, Sacks, Takeaways
- Each stat compared against the **whole league average**, over **L3 / L5 / L10 / Season**.
  - Team value on the **left**, league average on the **right**, bar between them.
- **Player game averages as a big, easy-to-read table** — C/ATT, PYDS, INT, carries, RUYDS, yards, TDs, etc. *"Make it super easy to read like Real does it."*

### 2.6 Video (vision — not yet built)

A feed of YouTube videos talking about a given game or team, with a toggle for **game-specific vs team-specific** content, filterable to shows like **Pat McAfee, ESPN, and Barstool**.

---

## 3. Design decisions already made

These were decided deliberately. Don't reverse them without a reason.

| Decision | Rationale |
| --- | --- |
| **Diverging teal / amber** for above/below average | Green-red is sportsbook profit-and-loss language, and the worst possible pair for red-green colour deficiency. Teal and amber separate by hue *and* lightness, so meaning survives greyscale. |
| **Team colour as page accent** | A Chiefs page should read red and a Lakers page purple before you read a word. Identity you register instantly. |
| **Tabs are a small-screen affordance only** | Above `xl`, every section renders at once. Tabs exist because a phone has no room — not because hiding information is good. See `components/layout/AdaptiveSection.tsx`. |
| **Percentile, not raw deviation, for bar length** | "+3 yards" and "+1 point" aren't comparable quantities; percentile puts unlike metrics on one scale. |
| **`higherIsBetter` on every metric** | Without it, a stingy defense renders as a weakness. |
| **Simulated data is always labelled** | Money decisions get made off betting lines. Unlabelled invented numbers would be genuinely misleading. |
| **One comparison idiom** | Team-vs-league uses the same left/right shape as game head-to-head, so the app has one way of comparing two numbers. |

---

## 4. Current state — what is actually true today

> ⚠️ An earlier version of this README claimed ESPN integration, a cloud user DB (then Supabase), Redis caching, and `/api/*` routes were complete. **They are not.** User data backend is **undecided**; draft SQL lives in `db/migrations/` only as history. Stale “done” claims were removed rather than half-corrected.

### Built and working

- **Home feed** (`/scores`) — preference-driven landing scope, responsive grid (1 → 2 → 3 → 4 columns), fantasy strip under the nav, active bets rail
- **Game card** — time, records, spread per side with the favourite weighted, O/U, broadcast + streaming, venue, weather, `@` home marker, win-probability bar
- **Team page** — team-coloured header, Offense/Defense league comparison over L3/L5/L10/Season, grouped player game-averages tables, recent form, schedule, roster, splits, history
- **Player page** — season strip, form sparkline, game log, splits, fantasy, career
- **Search** — players and teams
- **Bets** — tracking, P&L, add/edit
- **App shell** — one `AppShell`, one `NAV_ITEMS` source of truth, bottom nav on mobile / top nav from `md`

### Data reality

**The app runs entirely on mock data.** `lib/data/index.ts` returns `mockProvider` unconditionally. `lib/espn/client.ts` and `lib/redis/client.ts` exist but are not on the provider path. The only API route is Sentry's example. Prefs/watchlist use browser `localStorage` (`lib/data/mock/storage.ts`).

This is deliberate for now — the UI is designed against `SportsDataProvider` so a real sports-data implementation can drop in without rewriting components. **User auth and multi-device sync are not product decisions yet** — early docs mentioned Supabase; treat that as outdated, not a plan.

### Not built yet

- **Game detail is a modal, not a route.** It isn't linkable, the back button doesn't dismiss it, and changing a filter destroys the selection. This is the biggest structural flaw remaining.
- Real ESPN data
- The video feed (§2.6)
- Team-identity breakdowns vs top-5/top-10 opponents (§2.4)
- Games are not searchable — only players and teams
- Only NFL, NBA, CFB, CBB. The design mocks imply MLB, NHL and soccer.

---

## 5. Known data gaps

Two requirements have **no free data source**. Both need a decision, not just code.

| Requirement | Status |
| --- | --- |
| **% of bets / % of money on each side** | ESPN doesn't carry it; neither does The Odds API. This is Action Network / VSiN / Covers territory — paid or scraped. **Currently the slot is built and populated with no-vig implied win probability derived from the moneyline**, which is real and free, and labelled as such. `BettingConsensus` is shaped so a paid feed fills the same fields with no UI change. |
| **"How they play vs top-10 offenses/defenses"** | No API returns this. It's computable — rank all teams, bucket them, replay each team's game log against the buckets — but it's a real analytics pipeline, not a field to fetch. |

---

## 6. Architecture

```
app/
  scores/            Home. The landing surface — the slate.
  search/            Players + teams
  bets/              Bet tracking and P&L
  profile/           Preferences, including the opening view
  teams/[id]/        Team dashboard
  players/[id]/      Player dashboard
components/
  layout/            AppShell, Header, BottomNav, AdaptiveSection
  scores/            GameCard, GameDetailSheet, HeadToHeadCompare, PlayerStats
  stats/             LeagueBenchmarkPanel, PlayerAveragesTable, StatStrip,
                     PerformanceList, SplitsTable, FormSparkline
lib/
  data/
    provider.ts      THE SEAM. Every screen reads through SportsDataProvider.
    mock/            The only implementation today
  espn/              Written, not wired
  betting/           Odds maths, consensus resolution
  utils/teamColors   Luminance-aware team colour resolution
```

**The seam that matters:** `lib/data/provider.ts`. Components never fetch directly — they go through hooks that call `getProvider()`. Swapping in real data means implementing that interface, not rewriting the UI.

### Traps in this codebase

- **`sm` is redefined to 390px** in `tailwind.config.ts`. `sm:` is a *phone* breakpoint here, not tablet. Use `md:` / `lg:` / `xl:` for desktop work.
- **`.container` is nearly a no-op** — it only caps at 1400px and its padding is always overridden. Width is controlled by `AppShell`.
- Flex children holding scrollable chip rows need **`min-w-0`**, or they refuse to shrink and push siblings off-screen.
- Horizontal scroll-snap rails need **`scroll-padding-inline`** matching their padding, or the first item clips against the edge.

---

## 7. Working on this

```bash
bun install
bun dev            # http://localhost:3000
bun run build
bun run type-check
```

**Verify visually, not just by typechecking.** Several real bugs on this project — a 60px overflow at exactly 1024px, clipped chip rows, bars pointing the wrong way — were invisible to `tsc` and obvious in a browser. Drive the app at **393 / 768 / 1024 / 1440 / 1920** and check:

- No horizontal body overflow at any width
- Exactly one nav visible per width (bottom below `md`, top at and above)
- Mobile layout unregressed — screenshot before and after

### Stack

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind 3 · TanStack Query · Radix + shadcn/ui · Sentry · Vercel

`framer-motion` and `vaul` are installed but **unused** — adopting vaul for a real mobile drawer needs no new dependency.
