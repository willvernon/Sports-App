# 🎯 AGENTS.MD - Core Vision & Principles

# Personal Development Standards

## Core Principles

## ENV & Secrets
NEVER read .env files or secretes they will always be properly imported to files from load_dotenv() NOT hardcoded.

All code must uphold the three S's:

- **Speed** - Performant, no unnecessary overhead
- **Security** - No vulnerabilities, no data leakage
- **Simplicity** - No over-engineering, keep it readable

## Git Workflow

### Commits

#### Commit Messages

Do NOT include any Claude references in commit messages:
- No "Generated with Claude Code" footers
- No "Co-Authored-By: Claude" lines
- No mentions of AI assistance

Use [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitizen):

- `feat:` - new functionality
- `fix:` - bug fixes
- `docs:` - documentation
- `refactor:` - code refactoring
- `test:` - test additions/changes
- `chore:` - maintenance tasks
- `ci:` - CI/CD changes
- `perf:` - performance improvements

### Branches

Match commit convention:

- `feat/description`
- `fix/description`
- `refactor/description`
- etc.

## Security Rules

**Non-negotiable:**

- Never access, read, or process `.env` files or any secrets
- Never log sensitive data (tokens, keys, PII)
- No external analytics or telemetry
- No hardcoded secrets or credentials

## Post-Change Workflow

After making changes, always:

1. Run tests
2. Code review for:
   - Security vulnerabilities (injection, exposed secrets, etc.)
   - Performance issues (unnecessary loops, inefficient structures)
   - Simplicity (over-engineering, premature abstraction)
3. Lint/format

## Claude Behavior

### Always ask before:

- Adding new dependencies
- Refactoring code outside the current scope
- Modifying files outside the main working directory
- Changing configuration files

### Communication

- Explain reasoning when making decisions
- Big picture first, then break down into logical chunks
- Be direct, no fluff


> **For AI Agents**: This document defines the core vision, architecture principles, and non-negotiables for the Sports Betting Tracker app. Always refer to this before making changes.

> **⚠️ IMPORTANT**: Any edits to this file should be made to the other agent MD files (CLAUDE.md) to keep them synchronized.

---

## 🏆 Core Mission

**Build the fastest, most intuitive sports betting tracker that users actually want to use.**

This app exists to solve one problem: **Making it effortless to track bets and follow live games on mobile.**

---

## ⚡ The 8 Core Principles

### 1. **Lightning Fast** ⚡

- **< 3 seconds to any information**
- Every interaction must feel instant
- Smart caching with Redis (not aggressive API polling)
- Optimistic UI updates before server confirmation
- Edge runtime for API routes
- Image optimization with Next.js

**Implementation:**

```typescript
// Good: Smart caching with appropriate TTLs
const cachedData = await getCached(key);
if (cachedData) return cachedData;

// Bad: No caching, hitting DB every time
const data = await db.query(...);
```

### 2. **Mobile-First** 📱

- **Designed for phones, scales to desktop**
- Touch targets minimum 44x44px
- Thumb-friendly navigation at bottom
- Safe area handling (notches, home indicators)
- Gestures over clicks (swipe, pull-to-refresh)
- One-handed operation where possible

**Implementation:**

```tsx
// Good: Mobile-optimized touch target
<button className="min-h-[44px] min-w-[44px] active:scale-95">

// Bad: Tiny, hard-to-tap button
<button className="h-6 w-6">
```

### 3. **Real-Time** 🔴

- **Live updates without constant refreshing**
- Smart polling based on game status:
  - Live games: 30 seconds
  - Scheduled games: 5 minutes
  - Final games: No polling
- Live P&L calculations as scores change
- Automatic bet settlement when games end
- Visual indicators for live status

**Implementation:**

```typescript
// Good: Smart polling interval
const interval = game.status === "live" ? 30000 : 300000;

// Bad: Constant polling regardless of status
const interval = 5000; // Too aggressive!
```

### 4. **Kalshi Integration** 🎲

- **Unique prediction market integration**
- Display Kalshi odds inline with traditional odds
- Direct bet placement from game cards
- Market data synced every 5 minutes
- User position tracking (optional)
- Clear distinction between traditional bets and Kalshi markets

**Key Feature:** This is what makes us different from every other sports app.

### 5. **Smart Caching** 🧠

- **Intelligent, not aggressive**
- Cache based on data volatility:
  - Team logos: 7 days
  - Final scores: 24 hours
  - Live scores: 30 seconds
  - Scheduled games (>24h): 1 hour
  - Scheduled games (<24h): 15 minutes
- Graceful fallback when Redis unavailable
- Never block user experience for cache

**Implementation:**

```typescript
// Good: Fallback to API if cache fails
const data = (await getCached(key)) || (await fetchFromAPI());

// Bad: Crash if cache unavailable
const data = await getCached(key)!; // ❌
```

### 6. **Production-Ready** 🛡️

- **Built to last, not just to launch**
- Error boundaries on all major components
- Graceful degradation (app works without Redis, Kalshi, etc.)
- Auth + authorization on any multi-user store (when one is chosen; do not assume a vendor)
- Environment-based configuration
- Comprehensive logging (not console.log in production)
- Type-safe with TypeScript
- Linting and formatting enforced

**Non-Negotiables:**

- Never expose API keys in client code
- Always validate user input
- Always use parameterized queries (SQL injection prevention)
- Always check authentication before sensitive operations

### 7. **Beautiful UI** ✨

- **Smooth animations, intuitive design**
- Framer Motion for meaningful animations
- Consistent design system (shadcn/ui)
- Dark mode optimized (primary interface)
- Loading states (skeletons, not spinners)
- Empty states with helpful messaging
- Micro-interactions for feedback
- Accessibility (WCAG AA minimum)

**Design Philosophy:**

- Form follows function
- Every animation has purpose
- Consistency > novelty
- Speed > fancy effects

### 8. **Scalable** 📈

- **Start small, grow big**
- Modular architecture (easy to add sports, features)
- Database designed for growth (proper indexes, relationships)
- API routes follow RESTful conventions
- Separation of concerns (lib/, components/, app/)
- Feature flags ready (add new features without breaking old)
- Caching layer prevents database overload

**Architecture Pattern:**

```
app/              # Next.js routes
├── api/          # API endpoints
├── (pages)/      # UI pages
components/       # Reusable UI
lib/              # Business logic
├── types/        # TypeScript types
├── utils/        # Helpers
└── services/     # External APIs
```

---

## 🚫 Anti-Patterns (Never Do This)

### ❌ Performance Killers

```typescript
// BAD: Polling every second
setInterval(fetchData, 1000);

// BAD: No caching
const data = await fetch("/api/games"); // Every time!

// BAD: Blocking UI for non-critical data
await loadAllHistoricalData(); // User waits forever
```

### ❌ Mobile UX Failures

```tsx
// BAD: Tiny touch targets
<button className="h-4 w-4">×</button>

// BAD: Hover-only interactions
<div className="hover:show-menu">

// BAD: Desktop-first responsive
<div className="w-[1200px] md:w-full">
```

### ❌ Security Issues

```typescript
// BAD: Exposing secrets
const apiKey = process.env.KALSHI_API_KEY; // In client component!

// BAD: No auth check
export async function POST(request: Request) {
  const data = await request.json();
  await db.insert(data); // ❌ Anyone can insert!
}

// BAD: SQL injection risk
await db.query(`SELECT * FROM users WHERE id = ${userId}`);
```

### ❌ Scalability Problems

```typescript
// BAD: N+1 queries
for (const game of games) {
  const bets = await db.getBets(game.id); // ❌ Loop queries!
}

// BAD: Loading everything at once
const allGames = await db.getAllGamesEver(); // ❌ Millions of rows!

// BAD: No pagination
return { games: allResults }; // ❌ Send everything!
```

---

## 🎯 Feature Priority Framework

When adding new features, evaluate against these criteria:

### ✅ High Priority (Do This)

- Improves speed or perceived speed
- Enhances mobile experience
- Reduces friction in core flows
- Fixes bugs or security issues
- Improves reliability

### ⚠️ Medium Priority (Consider)

- Nice-to-have features
- Additional sports/leagues
- Advanced analytics
- Social features
- Customization options

### ❌ Low Priority (Maybe Later)

- Desktop-specific features
- Complex animations (if they slow things down)
- Features that complicate core flows
- Niche use cases

---

## 🏗️ Architecture Decisions

### Why Next.js 14 App Router?

- Server Components for performance
- Built-in API routes
- Edge runtime support
- Excellent TypeScript support
- Industry standard

### App user data store — **undecided**

- Prefs, watchlist, favorites, and (if resurrected) bets need **some** app-owned store
- Early drafts assumed Supabase (Postgres + Auth + RLS) — see `db/migrations/` as **historical schema only**
- **Do not wire a vendor until the product path is chosen.** Options remain open (Postgres SaaS, Vercel-native DB, local-only for longer, etc.)
- Sports/game data is separate: lake / provider path — never put cold sports facts only in the user DB

### Why Upstash Redis?

- Edge-compatible
- Serverless (pay for what you use)
- Global replication
- Simple API

### Why Kalshi?

- Unique differentiator
- Legal prediction markets
- Growing user base
- API available

### Why Tailwind CSS?

- Utility-first (fast development)
- Consistent design system
- Mobile-first by default
- Small bundle size

---

## 📊 Key Metrics to Optimize

### Performance

- **Time to Interactive**: < 3 seconds
- **First Contentful Paint**: < 1.5 seconds
- **Largest Contentful Paint**: < 2.5 seconds
- **Cumulative Layout Shift**: < 0.1

### User Experience

- **Tap to Action**: < 1 second
- **Bet Creation**: < 5 seconds (from game card to confirmed)
- **Game Load**: < 2 seconds
- **Live Update Latency**: < 30 seconds

### Reliability

- **Uptime**: > 99.9%
- **Error Rate**: < 0.1%
- **Cache Hit Rate**: > 80%
- **API Success Rate**: > 99%

---

## 🔄 Development Workflow

### Before Making Changes

1. **Read this document** (you're doing it!)
2. **Understand the user flow** being affected
3. **Check existing patterns** in the codebase
4. **Consider mobile impact** first
5. **Think about scale** (will this work with 10x data?)

### When Adding Features

1. **Start with types** (`lib/types/`)
2. **Build the API** (`app/api/`)
3. **Add caching** (if data is reused)
4. **Create components** (mobile-first)
5. **Add error handling**
6. **Test on mobile** (real device if possible)

### When Fixing Bugs

1. **Reproduce the issue**
2. **Check if it's a caching issue** (often is!)
3. **Add error boundary** if missing
4. **Fix root cause**, not symptoms
5. **Add logging** to prevent recurrence

---

## 🎨 Design System Quick Reference

### Colors

- **Primary**: Blue (`hsl(217, 91%, 60%)`)
- **Success**: Green (wins, positive P&L)
- **Danger**: Red (losses, negative P&L)
- **Warning**: Yellow (pending, caution)
- **Muted**: Gray (secondary text, borders)

### Typography

- **Headings**: Bold, clear hierarchy
- **Body**: Inter font, 16px base
- **Small**: 14px minimum (accessibility)

### Spacing

- **Touch Targets**: 44px minimum
- **Padding**: 4px increments (4, 8, 12, 16, 24, 32)
- **Gaps**: Consistent spacing (gap-2, gap-4, gap-6)

### Components

- **Cards**: Rounded corners (rounded-xl), subtle shadows
- **Buttons**: High contrast, clear states (hover, active, disabled)
- **Inputs**: Large touch areas, clear focus states
- **Sheets**: Bottom sheets for mobile actions

---

## 🚀 Deployment Checklist

Before deploying changes:

- [ ] Tested on mobile device (or simulator)
- [ ] Checked performance (Lighthouse > 90)
- [ ] Verified caching works
- [ ] Confirmed error handling
- [ ] Tested without Redis (graceful degradation)
- [ ] Tested without Kalshi (app still works)
- [ ] Checked TypeScript types
- [ ] Ran linter
- [ ] Tested authentication flows (if auth is in use)
- [ ] Verified auth / data-access rules (if a multi-user store is in use)

---

## 💡 Remember

> **"Fast, mobile-first, and reliable beats feature-rich and slow every time."**

When in doubt:

1. **Choose speed** over features
2. **Choose mobile** over desktop
3. **Choose simplicity** over complexity
4. **Choose reliability** over novelty

---

## 📞 Questions to Ask Yourself

Before implementing anything, ask:

1. **Does this make the app faster?** (or at least not slower)
2. **Does this work well on mobile?** (thumb-friendly?)
3. **Will this scale?** (with 10x users, 100x data?)
4. **Is this secure?** (no exposed secrets, proper auth?)
5. **Does this fit the vision?** (betting tracker, not social network)

If you answer "no" to any of these, reconsider the approach.

---

## 🎯 The North Star

**Every decision should optimize for: A user opening the app, seeing their bets, checking live scores, and placing a new bet—all in under 30 seconds.**

That's it. That's the app.

Everything else is in service of that goal.

---

## Git Commits

**Do NOT add Claude as a co-author.** Use the following format:

```
Type: Short description

- Detail 1
- Detail 2
```

**Commit type prefixes:**

- `Feat:` - New feature
- `Fix:` - Bug fix
- `Refactor:` - Code restructuring (no behavior change)
- `Style:` - Formatting, whitespace, linting
- `Docs:` - Documentation only
- `Config:` - Configuration files, dependencies
- `Chore:` - Maintenance, cleanup
- `Test:` - Adding or updating tests

---

These examples should be used as guidance when configuring Sentry functionality within a project.

# Exception Catching

Use `Sentry.captureException(error)` to capture an exception and log the error in Sentry.
Use this in try catch blocks or areas where exceptions are expected

# Tracing Examples

Spans should be created for meaningful actions within an applications like button clicks, API calls, and function calls
Use the `Sentry.startSpan` function to create a span
Child spans can exist within a parent span

## Custom Span instrumentation in component actions

The `name` and `op` properties should be meaninful for the activities in the call.
Attach attributes based on relevant information and metrics from the request

```javascript
function TestComponent() {
  const handleTestButtonClick = () => {
    // Create a transaction/span to measure performance
    Sentry.startSpan(
      {
        op: "ui.click",
        name: "Test Button Click",
      },
      (span) => {
        const value = "some config";
        const metric = "some metric";

        // Metrics can be added to the span
        span.setAttribute("config", value);
        span.setAttribute("metric", metric);

        doSomething();
      }
    );
  };

  return (
    <button type="button" onClick={handleTestButtonClick}>
      Test Sentry
    </button>
  );
}
```

## Custom span instrumentation in API calls

The `name` and `op` properties should be meaninful for the activities in the call.
Attach attributes based on relevant information and metrics from the request

```javascript
async function fetchUserData(userId) {
  return Sentry.startSpan(
    {
      op: "http.client",
      name: `GET /api/users/${userId}`,
    },
    async () => {
      const response = await fetch(`/api/users/${userId}`);
      const data = await response.json();
      return data;
    }
  );
}
```

# Logs

Where logs are used, ensure Sentry is imported using `import * as Sentry from "@sentry/nextjs"`
Enable logging in Sentry using `Sentry.init({  enableLogs: true })`
Reference the logger using `const { logger } = Sentry`
Sentry offers a consoleLoggingIntegration that can be used to log specific console error types automatically without instrumenting the individual logger calls

## Configuration

In NextJS the client side Sentry initialization is in `instrumentation-client.(js|ts)`, the server initialization is in `sentry.server.config.ts` and the edge initialization is in `sentry.edge.config.ts`
Initialization does not need to be repeated in other files, it only needs to happen the files mentioned above. You should use `import * as Sentry from "@sentry/nextjs"` to reference Sentry functionality

### Baseline

```javascript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://cc1a8732bc5f238555b5bb479be80b25@o4510564932452352.ingest.us.sentry.io/4510659484778496",

  enableLogs: true,
});
```

### Logger Integration

```javascript
Sentry.init({
  dsn: "https://cc1a8732bc5f238555b5bb479be80b25@o4510564932452352.ingest.us.sentry.io/4510659484778496",
  integrations: [
    // send console.log, console.warn, and console.error calls as logs to Sentry
    Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
  ],
});
```

## Logger Examples

`logger.fmt` is a template literal function that should be used to bring variables into the structured logs.

```javascript
logger.trace("Starting database connection", { database: "users" });
logger.debug(logger.fmt`Cache miss for user: ${userId}`);
logger.info("Updated profile", { profileId: 345 });
logger.warn("Rate limit reached for endpoint", {
  endpoint: "/api/results/",
  isEnterprise: false,
});
logger.error("Failed to process payment", {
  orderId: "order_123",
  amount: 99.99,
});
logger.fatal("Database connection pool exhausted", {
  database: "users",
  activeConnections: 100,
});
```

_Last Updated: January 5, 2026_
_Version: 1.1_

**This document is the source of truth. When code conflicts with this document, this document wins.**
