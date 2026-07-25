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
