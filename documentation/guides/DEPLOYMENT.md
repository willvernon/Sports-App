# Deployment Guide

This guide will walk you through deploying the Sports App V2 to Vercel.

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **Supabase Project**: Set up at [supabase.com](https://supabase.com)
3. **Upstash Redis**: Set up at [upstash.com](https://upstash.com)
4. **Kalshi API Access**: Get credentials at [kalshi.com/api](https://kalshi.com/api)

## Step 1: Prepare Your Environment Variables

Create a `.env.local` file (or add these to Vercel's environment variables):

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Upstash Redis
UPSTASH_REDIS_REST_URL=your_redis_url
UPSTASH_REDIS_REST_TOKEN=your_redis_token

# Kalshi API
KALSHI_API_BASE_URL=https://api.kalshi.com/v1
KALSHI_API_KEY_ID=your_kalshi_api_key_id
KALSHI_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
your_rsa_private_key_here
-----END PRIVATE KEY-----"

# Cron Job Security
CRON_SECRET=generate_a_random_secret_here

# ESPN API (optional rate limiting)
ESPN_API_KEY=optional_espn_api_key
```

## Step 2: Set Up Supabase

1. **Run Migrations**:

   ```bash
   cd supabase
   supabase db push
   ```

2. **Enable RLS**: Ensure Row Level Security is enabled on all tables

3. **Set Up Auth**: Configure email/password authentication in Supabase dashboard

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel CLI

```bash
# Install Vercel CLI
bun add -g vercel

# Login to Vercel
vercel login

# Deploy
vercel

# Add environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
# ... add all other env vars

# Deploy to production
vercel --prod
```

### Option B: Deploy via GitHub

1. **Push to GitHub**:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin your_github_repo_url
   git push -u origin main
   ```

2. **Connect to Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your GitHub repository
   - Add all environment variables
   - Click "Deploy"

## Step 4: Configure Vercel Cron Jobs

The `vercel.json` file already includes cron job configuration:

```json
{
  "crons": [
    {
      "path": "/api/cron/sync-live-games",
      "schedule": "*/1 * * * *"
    },
    {
      "path": "/api/cron/sync-kalshi-markets",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/cron/settle-bets",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

**Important**: Add the `CRON_SECRET` to your Vercel environment variables for security.

## Step 5: Post-Deployment Checks

1. **Test Authentication**:
   - Visit `/login` and create an account
   - Verify email confirmation works

2. **Test Game Data**:
   - Check `/scores` page loads
   - Verify games are displaying correctly

3. **Test Cron Jobs**:
   - Check Vercel logs to ensure cron jobs are running
   - Verify live game updates are working

4. **Test Betting Features**:
   - Add a bet
   - Check bet carousel displays correctly
   - Verify P&L calculations

## Step 6: Monitoring & Analytics

### Vercel Analytics

Enable Vercel Analytics in your project settings:

```bash
bun add @vercel/analytics
```

Add to `app/layout.tsx`:

```typescript
import { Analytics } from "@vercel/analytics/react";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### Error Monitoring

Consider adding Sentry for error tracking:

```bash
bun add @sentry/nextjs
```

## Step 7: Performance Optimization

1. **Enable Edge Caching**: Already configured via Upstash Redis
2. **Image Optimization**: Next.js Image component configured
3. **Code Splitting**: Automatic with Next.js App Router
4. **Compression**: Enabled by default on Vercel

## Troubleshooting

### Cron Jobs Not Running

- Ensure `CRON_SECRET` is set in environment variables
- Check Vercel logs for errors
- Verify cron schedule syntax in `vercel.json`

### Supabase Connection Issues

- Verify environment variables are correct
- Check Supabase project is not paused
- Ensure RLS policies allow access

### Kalshi API Errors

- Verify RSA private key is correctly formatted
- Check API key ID is correct
- Ensure API key has necessary permissions

### Redis Connection Issues

- Verify Upstash credentials
- Check Redis instance is active
- Monitor rate limits

## Production Checklist

- [ ] All environment variables set
- [ ] Supabase migrations applied
- [ ] RLS policies enabled
- [ ] Cron jobs configured
- [ ] Analytics enabled
- [ ] Error monitoring set up
- [ ] Custom domain configured (optional)
- [ ] SSL certificate active
- [ ] Performance tested (Lighthouse score > 90)
- [ ] Mobile responsiveness verified
- [ ] Cross-browser testing completed

## Maintenance

### Regular Tasks

1. **Monitor Cron Jobs**: Check logs weekly
2. **Update Dependencies**: Run `bun update` monthly
3. **Review Analytics**: Check user behavior and performance
4. **Backup Database**: Supabase handles this automatically
5. **Monitor API Usage**: Track ESPN and Kalshi API limits

### Scaling Considerations

- **Database**: Supabase scales automatically
- **Redis**: Upgrade Upstash plan if needed
- **Vercel**: Pro plan for higher limits
- **API Rate Limits**: Monitor and adjust polling intervals

## Support

For issues or questions:

- Vercel: [vercel.com/support](https://vercel.com/support)
- Supabase: [supabase.com/support](https://supabase.com/support)
- Upstash: [upstash.com/docs](https://upstash.com/docs)
- Kalshi: [kalshi.com/support](https://kalshi.com/support)
