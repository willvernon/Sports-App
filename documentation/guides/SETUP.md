# Setup Guide - Sports Betting App

Follow these steps to get your app running locally.

## 📋 Prerequisites

- Bun installed (`curl -fsSL https://bun.sh/install | bash`)
- Git
- A Supabase account (free tier is fine)
- An Upstash account (free tier is fine)
- Optional: Kalshi account for live betting odds

---

## 🚀 Quick Start (5 minutes)

### 1. Install Dependencies

```bash
cd /Users/vernon/Developer/Sports-App-V2
bun install
```

### 2. Set Up Supabase

**a) Create a new project:**

- Go to https://supabase.com/dashboard
- Click "New Project"
- Choose a name, database password, and region
- Wait ~2 minutes for setup

**b) Get your credentials:**

- Go to Project Settings → API
- Copy the `Project URL` and `anon public` key

**c) Run the database migration:**

- Go to SQL Editor in Supabase dashboard
- Copy the contents of `supabase/migrations/001_initial_schema.sql`
- Paste and run it

### 3. Set Up Upstash Redis

**a) Create a Redis database:**

- Go to https://console.upstash.com/redis
- Click "Create Database"
- Choose a name and region (pick closest to you)
- Select "Global" for edge caching

**b) Get your credentials:**

- Click on your database
- Go to "REST API" tab
- Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

### 4. Create Environment File

```bash
# Copy the example file
cp env.example .env.local

# Edit with your credentials
nano .env.local
```

**Fill in these required values:**

```env
# From Supabase (step 2)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# From Upstash (step 3)
UPSTASH_REDIS_REST_URL=https://xxxxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=AXX...

# Optional - leave empty for now
KALSHI_API_KEY=
KALSHI_API_SECRET=
CRON_SECRET=your-random-secret
```

### 5. Start Development Server

```bash
bun dev
```

Visit http://localhost:3000 🎉

---

## 🔧 Detailed Setup

### Supabase Configuration

After running the migration, your database will have:

- ✅ 6 tables (profiles, teams, games, kalshi_markets, user_bets, user_watchlist)
- ✅ Row Level Security enabled
- ✅ Auth triggers configured
- ✅ Indexes for performance

**Test your setup:**

```bash
# In Supabase SQL Editor, run:
SELECT * FROM teams LIMIT 1;
# Should return empty (no teams seeded yet)
```

### Upstash Redis Configuration

**Test your connection:**

```bash
# Create a test file
echo 'import { redis } from "./lib/redis/client";
const test = await redis.set("test", "hello");
console.log(await redis.get("test"));' > test-redis.ts

bun run test-redis.ts
# Should output: "hello"
```

### Kalshi API (Optional)

**Only needed for:**

- Live betting odds
- User position syncing

**For development:**

- You can skip this and use mock data
- The app will work without it (just no odds displayed)

**To set up:**

1. Sign up at https://kalshi.com
2. Go to Settings → API
3. Generate API key
4. Add to `.env.local`

---

## 📊 Verify Everything Works

### Test API Endpoints

```bash
# Test ESPN API (no auth needed)
curl http://localhost:3000/api/games?league=NFL&date=2026-01-03

# Should return games data (or empty array if no games that day)
```

### Test Database Connection

```bash
# In your browser console after visiting the app:
fetch('/api/games?league=NFL')
  .then(r => r.json())
  .then(console.log)
```

---

## 🐛 Troubleshooting

### "UPSTASH_REDIS_REST_URL is not defined"

- Make sure `.env.local` exists in project root
- Restart dev server after adding env vars

### "Supabase error: JWT expired"

- Your anon key might be wrong
- Copy it again from Supabase dashboard

### "Failed to fetch from ESPN"

- ESPN API might be rate-limited
- Wait a few minutes and try again
- Check your internet connection

### Database migration fails

- Make sure you're using the SQL Editor in Supabase
- Run each CREATE statement one at a time if needed
- Check for syntax errors

---

## 🎯 Next Steps

Once everything is running:

1. **Seed some test data:**
   - Teams will be auto-populated when you first fetch games
   - Or manually add teams to test

2. **Test authentication:**
   - Sign up for an account
   - Profile should auto-create

3. **Start building frontend:**
   - All backend APIs are ready
   - Focus on UI components next

---

## 📚 Useful Commands

```bash
# Development
bun dev              # Start dev server
bun build            # Build for production
bun start            # Start production server

# Database
# Run migrations in Supabase SQL Editor

# Testing
bun run test-redis.ts  # Test Redis connection

# Deployment
vercel               # Deploy to Vercel
```

---

## 🔒 Security Notes

- Never commit `.env.local` to git (it's in .gitignore)
- Use service role key only in server-side code
- Rotate keys if accidentally exposed
- Enable RLS policies in production

---

## 💡 Tips

1. **Use Supabase Studio** for viewing data
2. **Check Upstash console** for cache hit rates
3. **Monitor Vercel logs** in production
4. **Test on real mobile devices** early

---

## 🆘 Need Help?

- Supabase docs: https://supabase.com/docs
- Upstash docs: https://docs.upstash.com/redis
- Next.js docs: https://nextjs.org/docs

Your backend is 100% complete - focus on building the UI! 🚀
