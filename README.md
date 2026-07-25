# Sports Betting App - Next Generation

A mobile-first sports betting tracking app built with Next.js 14, Supabase, and Kalshi integration.

## 🚀 Current Implementation Status

### ✅ Completed (Backend & Infrastructure)

1. **Foundation Setup**
   - Next.js 14 with App Router
   - TypeScript (strict mode)
   - Tailwind CSS with mobile-first breakpoints
   - PWA configuration

2. **Database (Supabase)**
   - Complete schema with RLS policies
   - Tables: profiles, teams, games, kalshi_markets, user_bets, user_watchlist
   - Migrations ready to run
   - Auth integration configured

3. **Caching Layer (Upstash Redis)**
   - Edge caching configured
   - Smart TTL strategy for different data types
   - Cache key generators and helper functions

4. **Kalshi Integration**
   - Full API client implementation
   - Odds conversion utilities (Kalshi ↔ American odds)
   - Market mapping and discovery
   - API endpoint: `/api/kalshi/markets`

5. **ESPN Integration**
   - Complete ESPN API client
   - Support for NFL, NBA, CFB, CBB
   - Live game data with possession tracking
   - Down & distance for football

6. **Betting Logic**
   - Live P&L calculation for all bet types
   - Support for moneyline, spread, total, props, parlays
   - Bet settlement logic

7. **API Routes**
   - `/api/bets` - CRUD for user bets
   - `/api/bets/[id]` - Update/delete specific bet
   - `/api/watchlist` - Add/remove games from watchlist
   - `/api/games` - Get games with filtering (All/My Teams/Watching)
   - `/api/kalshi/markets` - Get Kalshi markets for games

### 🚧 Remaining Work (Frontend & Polish)

1. **Auth Pages** - Login/signup UI
2. **Mobile Layout** - Header, tabs, navigation
3. **Game Card Component** - Live indicators, possession icons
4. **Bet Carousel** - Horizontal scroll of active bets
5. **Add Bet Sheet** - Bottom sheet for adding bets
6. **Game Detail Sheet** - Expanded view with stats/markets
7. **Watchlist/Favorites** - UI for managing favorites
8. **Live Polling** - Real-time score updates
9. **Kalshi Sync** - User position syncing
10. **Cron Jobs** - Automated data sync
11. **Image Optimization** - Team logos
12. **Performance Polish** - Skeletons, animations
13. **Testing** - Device testing, Lighthouse
14. **Deployment** - Vercel deployment

## 📦 Installation

```bash
# Install dependencies
bun install

# Set up environment variables
cp .env.example .env.local
# Fill in your Supabase, Upstash, and Kalshi credentials

# Run Supabase migrations
cd supabase
# Follow instructions in supabase/README.md

# Start development server
bun dev
```

## 🔑 Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Upstash Redis
UPSTASH_REDIS_REST_URL=your_redis_url
UPSTASH_REDIS_REST_TOKEN=your_redis_token

# Kalshi API
KALSHI_API_KEY=your_kalshi_key
KALSHI_API_SECRET=your_kalshi_secret

# Vercel Cron
CRON_SECRET=your_cron_secret
```

## 🏗️ Architecture

### Data Flow

```
User → Next.js → Redis Cache → Supabase DB
                ↓
            ESPN API (live scores)
                ↓
            Kalshi API (odds)
```

### Mobile-First Design

- Touch-optimized (44px minimum tap targets)
- Thumb-zone navigation
- Safe-area handling for iOS
- PWA-ready with offline support
- Optimized for 4G/5G networks

## 📱 Key Features

### Implemented (Backend)

- ✅ Real-time score tracking with ESPN API
- ✅ Kalshi prediction market integration
- ✅ Comprehensive bet tracking (all bet types)
- ✅ Live P&L calculation
- ✅ Smart caching for performance
- ✅ User authentication ready
- ✅ Watchlist functionality
- ✅ Favorite teams support

### To Implement (Frontend)

- 🚧 Mobile-first UI components
- 🚧 Bet carousel with live updates
- 🚧 Game detail sheets
- 🚧 Add bet flow (manual + Kalshi)
- 🚧 Live polling for scores
- 🚧 Animations and transitions
- 🚧 Loading states and skeletons

## 🎯 API Endpoints

### Games

- `GET /api/games?league=NFL&date=2026-01-03&tab=all&userId=xxx`
  - Returns games with Kalshi markets and user bets
  - Supports filtering by All/My Teams/Watching

### Bets

- `GET /api/bets?status=pending&include_game=true`
  - Get user's bets with live P&L
- `POST /api/bets`
  - Create new bet
- `PATCH /api/bets/[id]`
  - Update bet
- `DELETE /api/bets/[id]`
  - Delete bet

### Watchlist

- `POST /api/watchlist`
  - Add game to watchlist
- `DELETE /api/watchlist/[gameId]`
  - Remove from watchlist

### Kalshi

- `GET /api/kalshi/markets?gameId=xxx`
  - Get Kalshi markets for a game
  - Returns traditional odds format

## 🗄️ Database Schema

### Key Tables

**profiles** - User profiles with favorite teams
**teams** - NFL/NBA/CFB/CBB teams with Kalshi tickers
**games** - Denormalized game data for speed
**kalshi_markets** - Prediction market data
**user_bets** - Bet tracking with P&L
**user_watchlist** - Watched games

See `supabase/migrations/001_initial_schema.sql` for full schema.

## 🔒 Security

- Row Level Security (RLS) enabled on all user tables
- Users can only access their own bets and watchlist
- API key encryption for Kalshi sync
- Supabase Auth for authentication

## 🚀 Performance

### Caching Strategy

| Data Type              | TTL | Cache Layer |
| ---------------------- | --- | ----------- |
| Live games             | 30s | Redis       |
| Scheduled games (>24h) | 1h  | Redis       |
| Final games            | 24h | Redis       |
| Team data              | 7d  | Redis       |
| Kalshi markets         | 5m  | Redis       |

### Optimization

- Edge API routes for low latency
- Server Components for 0 JS initial load
- Image optimization (WebP/AVIF)
- Code splitting and lazy loading
- Virtual scrolling for large lists

## 📊 Tech Stack

**Frontend:**

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Framer Motion
- TanStack Query
- Vaul (bottom sheets)
- shadcn/ui

**Backend:**

- Supabase (PostgreSQL + Auth)
- Upstash Redis
- Next.js API Routes (Edge)

**APIs:**

- ESPN API (scores)
- Kalshi API (odds)

**Deployment:**

- Vercel (recommended)

## 📝 Next Steps

1. Build auth pages (login/signup)
2. Create mobile layout with navigation
3. Implement GameCard component
4. Build bet carousel
5. Create add bet flow
6. Add live polling
7. Set up Vercel Cron jobs
8. Deploy to production

## 🤝 Contributing

This is a production-level application. Follow best practices:

- TypeScript strict mode
- Mobile-first design
- Comprehensive error handling
- Performance optimization
- Accessibility (WCAG AA)

## 📄 License

Private project - All rights reserved
