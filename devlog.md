# Sports-App-V2 — Devlog

Work journal — decisions, pivots, next. Not full docs.

---

## 2026-04-28

- Initialized devlog during repo reorganization.

---

## *2026-07-21*

### Scores polish + data path
> Cold NFL lake stays; live is a separate hot path; app owns user data.

- Sport selector + games filter; special-game badges (playoffs / All-Star / championship / NFL assets)
- Scores fixes: URL state, live detail sync, team-filter UX, CFB/CBB fixtures, a11y/touch, lighter polling
- Mapped app data needs vs `lake.raw.nfl_*` — lake is solid for **cold NFL**; gaps = live state, user/bets, other leagues, Kalshi

**Key decisions:**
- Hot (live clock/score) ≠ medallion path; merge at serve; flip to cold on `final`
- User bets / watchlist / favorites stay app DB — never lake

**Plans / next:**
- Wire cold NFL from lake (teams + schedules → Game cards)
- Live overlay (ESPN-class) for in-progress only
- App store for bets/prefs; NBA/CFB/CBB later

---

## *2026-07-25* — desktop layer + at-a-glance card

> Merged from `claude/home-feed-desktop-redesign` (`37c9917`). Vision: minimum clicks to target; Apple Sports / Real as the bar; never look like a sportsbook.

- **AppShell** replaces the shell copy-pasted across all 6 pages. One `NAV_ITEMS` + one `isActive` predicate — BottomNav and Header had drifted into two versions with different contents
- Game grid 1 → 2 → 3 → 4 cols up to 1680px. Nothing used `lg:` before; every page was a 672px column on any monitor
- **Game card**: records, spread per side with the favourite weighted, O/U, broadcast + streaming, venue, weather, `@` home marker, win-prob bar. `TeamLogo` falls back to initials
- **Opening view** preference: league / my teams / my leagues / all. `/scores` applies it only when no query params, so URLs still win
- Team + player pages to full width. `AdaptiveSection` = tabs below `xl`, everything visible above it
- Team page leads with **Offense / Defense vs league average** over L3/L5/L10/season; metric sets are per sport
- Grouped **player game averages** table (Passing / Rushing / Receiving)
- README rewritten as vision + honest current state

**Key decisions:**
- No free source for **bet%/money%** — slot built, filled with no-vig implied probability from the moneyline, labelled. `BettingConsensus` shaped so a paid feed drops in with no UI change
- Diverging **teal/amber**, never green/red — that's sportsbook P&L language and the worst pair for red-green deficiency
- Team colour as page accent; one comparison idiom app-wide (team left, league right)
- Every metric carries `higherIsBetter`; percentile drives bar length, not raw deviation
- Tabs are a phone affordance, not an information-hiding strategy

**Found / fixed (all invisible to `tsc`, all caught in a browser):**
- Games were *below the fold on mobile* — Fantasy + Active Bets ate the entire first screen
- `safe-bottom` in BottomNav is a spacing-scale key, not a class — Tailwind never emitted it, so iOS home-indicator padding was silently missing. Now `pb-safe-bottom`
- 60px overflow at exactly 1024px: flex child without `min-w-0`
- `--surface`, `--surface-elevated`, `--primary-dark` referenced by tailwind.config but never declared → `bg-surface` compiled to nothing
- Summary strip and benchmark panel disagreed on screen (24.0 PPG vs 19.4) — stored aggregate vs computed from the game log

---

## *2026-07-25* — pro stats layer

> The app stops being a scoreboard and becomes a decision surface.

- **`lib/data/mock/pro.ts`** (~1.1k lines) + `getPlayerPro` / `getTeamPro` / `getGamePro` on the provider
- New `components/pro/*`: UsagePanel, TrendsPanel, SituationSplits, KeyMatchupsPanel, NextMatchupCard, DepthChart, H2HSeriesPanel, MarketBoardPanel, PlayByPlayStrip, LiveCoverBar, InjuryBadge, EdgeJournal, **DataHonesty**
- Player page rebuilt as a betting-decision surface: `PlayerPropSheet`, `CareerTable`, richer `StatStrip` / `PerformanceList`
- **Positional stat ranks** via `lib/utils/metricTone.ts` — teal above mid-pack, amber below, neutral when no percentile
- `fix: tighten pro UI hierarchy and scannable layout` — density pass over the new panels

**Key decisions:**
- Rank players against **same position**, not the league — 250 pass yds/g is unremarkable for a QB, impossible for an RB
- Tone lives in one helper so team benchmarks and player ranks can't drift apart
- A `DataHonesty` component exists — provenance is a first-class UI concern, not a footnote

---

## *2026-07-25* — correctness, scope cut, perf

- `fix: correct live cover/settlement math and mock game singleton` — settlement was wrong, and mock games were being rebuilt per import instead of shared
- `fix: stabilize bets page useMemo deps`
- **`chore: park personal bet tracking`** — `/bets` pulled from nav (−665 lines) to keep focus on the stats UI. Betting *context* stays on cards; personal P&L tracking is deferred
- `perf: smarter query polling, caches, and stable swipe listeners` — polling intervals, staleTime across the hooks, `useSwipe` listener churn

**Plans / next (as of 2026-07-25; partially superseded 2026-07-29+):**
- Team identity: perf vs top-5 / top-10 offences & defences (needs a real pipeline)
- MLB / NHL / soccer not modelled
- Video feed (McAfee / ESPN / Barstool, game-vs-team toggle) still unbuilt
- ~~Game detail as route~~ / ~~ESPN live provider~~ done later (see 2026-07-29+)

> **Branch note (superseded 2026-08-13):** `claude/home-feed-desktop-redesign` had one commit past the merge (`1c475ec`) that duplicated `69e3cc1` on main. Deleted. `claude/sports-tracking-ux-v5kv49` is an unrelated history — still GitHub's default, so it cannot be deleted until default is switched to `main`.

---

## *2026-07-28*

### Production-readiness snapshot (where we are)
> UI is a strong design demo; not ready for real multi-user production. `getProvider()` always returns `mockProvider`. Auth/DB/API not wired. Bets parked on main (`a1a29355`).

**Overall:** internal demo / maybe friends-alpha with a fake-data banner — **not** public beta or production.

| Area | Score | Notes |
| --- | ---: | --- |
| Home / scores UI | 70% | Polished responsive slate |
| Game cards | 75% | Dense at-a-glance; mock values |
| Game detail | 40% | Modal only — biggest structural gap |
| Team / player pages | 65% | Strong layout; mock stats |
| Search | 45% | Players + teams only; no games |
| Profile / prefs | 35% | `localStorage` only |
| Watchlist / favorites | 25% | Client-only; known dialog bug |
| Bet tracking | 15% | Parked; out of nav |
| Live scores / polling | 20% | Hooks exist; no real feed |
| Real sports data | 10% | ESPN client unused |
| Redis cache | 10% | Stub only |
| Auth / multi-user | 0% | No login path in app |
| User store (was Supabase) | 10% | Vendor **undecided**; draft SQL in `db/migrations/` only |
| Product APIs | 5% | Sentry example only |
| Kalshi / markets | 5% | Vision |
| Sentry | 50% | SDK present; example pages still in tree |
| Deploy / build | 40% | `typescript.ignoreBuildErrors: true` |
| Tests | 20% | Thin Playwright |
| Mobile shell / nav | 70% | Intentional |
| PWA / offline | 30% | Manifest only |

**Critical path to allow users:**
1. Real data behind `SportsDataProvider` (cold slate + live overlay)
2. Auth + app user store for prefs/watchlist (vendor **undecided**; bets if resurrected)
3. Game detail as a route
4. Drop example surfaces; turn off `ignoreBuildErrors`
5. Honest empty/error states when APIs fail

### Backend assumption cleanup
> Supabase is no longer the assumed user DB/auth path.

- Renamed `supabase/migrations` → `db/migrations` with README marking schema as historical
- Neutralized AGENTS/README/guides: user store **undecided**; mock UI needs no cloud DB
- Temp docs bannered as outdated; early Supabase env/setup instructions retired from living guides

### Session status — **superseded by 2026-07-29+ ESPN work**
> Real data provider path is now live (hybrid ESPN). User-store vendor still open.

## *2026-07-29*

### ESPN live scoreboard wired (hybrid provider)

- Default `getProvider()` → `liveProvider` (ESPN scores/teams/detail + local user store)
- API routes: `/api/games`, `/api/games/[id]`, `/api/games/[id]/detail`, `/api/teams`
- Transforms: nested moneyline/spread/total, records, special badges, possession, indoor weather, streaming vs linear
- Game ids namespaced `LEAGUE-eventId` (ESPN team ids collide across sports)
- Summary → boxscore compare rows + player stat categories; historical finals rebuild from summary header
- In-memory TTL cache (Redis still stub); upcoming uses default week slate + 3-day probe (not 14×4 hammer)
- Scores empty-state + fetch error/retry UX; favorite mock ids migrate to ESPN ids

**Verify:** CFB upcoming ~99 cards with lines; NFL final detail (BUF@JAX) 10 compare rows + player groups; cold all-league upcoming ~0.5s warm.

**Next:**
- Game detail as a real route (linkable, back-safe)
- Team/player dashboards off ESPN when mock gaps show
- Optional MLB/NHL; re-wire Upstash when ready

---

## *2026-07-29* (cont.)

### Game detail is a route

- `/games/[id]` page with back → scores (history-aware), watch star, live poll via `useGame` + `useGameDetails`
- Shared `GameDetailView` (sheet wrapper kept for optional use)
- Scores cards use real `href` (middle-click / share / prefetch)
- Nav keeps Scores lit on `/games/*`
- Empty today slate links to upcoming; pro context no longer hard-requires mock game ids

**Next:** ESPN team/player dashboards; real odds books; Upstash

---

## *2026-07-29* (feature build-out)

### Teams + game pro from ESPN

- `/api/teams/[id]` profile (record, standing, form from schedule)
- `/api/teams/[id]/roster` full roster; `/api/teams/[id]/schedule` season performances with game links
- `/api/games/[id]/pro` — pick-center markets, scoring PBP, predictor matchups
- Live provider wired; team page schedule uses ESPN season slate + links to `/games/[id]`

**Smoke:** Chiefs roster 91, schedule 17; BUF@JAX pro 9 scoring plays, spread −1.5

**Next:** player pages from ESPN; depth/injuries; hide empty mock panels on live teams

---

## *2026-07-30*

### Backlog execution wave

- ESPN players: `/api/players/[id]` + performances (common v3 athlete + gamelog)
- Live search: `/api/search` players/teams/games; search UI tab for games
- Team pro: depth chart + roster injuries via `/api/teams/[id]/pro`
- README current-state refresh

**Smoke:** Mahomes profile + game log; search Mahomes; TCU games; Chiefs depth/injuries

**Next:** O/D benchmarks, Supabase user store, Redis, MLB

---

## *2026-08-13* — branch hygiene

> Work from **`main`**. GitHub's default is still the stale Claude branch (token cannot change it).

**Deleted (merged / leftover):**
- `feat/player-page-layout` — already an ancestor of `main` (`8913f2b`)
- `claude/home-feed-desktop-redesign` — merged at `37c9917`; leftover `1c475ec` duplicated positional ranks already on main via `metricTone`

**Kept:**
- `main` — current product (`038306b`, ESPN live data)
- `feat/game-card-center-layout` — 1 commit ahead of `main`, 0 behind (`b5e6538` center cards / scores hardening). Already up to date; not merged.
- `claude/sports-tracking-ux-v5kv49` — unrelated history, **cannot delete while it is the GitHub default**

**Owner action required:** GitHub → Settings → General → Default branch → switch to `main`, then delete `claude/sports-tracking-ux-v5kv49`. Until then, `git clone` checks out the old empty-looking app.

---
