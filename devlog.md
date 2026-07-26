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

**Plans / next:**
- **Game detail is still a modal, not a route** — not linkable, back button doesn't dismiss, a filter change destroys the selection. Biggest structural gap
- Team identity: perf vs top-5 / top-10 offences & defences (needs a real pipeline — rank, bucket, replay game logs)
- Wire real ESPN through `SportsDataProvider`; everything is still `mockProvider` and the only API route is Sentry's example
- Games aren't searchable; MLB / NHL / soccer not modelled
- Video feed (McAfee / ESPN / Barstool, game-vs-team toggle) still unbuilt

> **Branch note:** `claude/home-feed-desktop-redesign` has one commit past the merge (`1c475ec`, player positional ranks) that duplicates what `69e3cc1` already did on main via `metricTone`. Don't merge it — take the main implementation.
> `claude/sports-tracking-ux-v5kv49` is an **unrelated history** — a from-scratch app built when this repo briefly appeared empty. Not part of this lineage.

---
