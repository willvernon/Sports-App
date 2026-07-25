# Post-Setup Notes

## Important: Generate Supabase Types

After setting up your Supabase project and running the migrations, you **MUST** generate TypeScript types for full type safety:

```bash
# Install Supabase CLI if you haven't
brew install supabase/tap/supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Generate types
supabase gen types typescript --linked > lib/supabase/database.types.ts
```

This will replace the placeholder `database.types.ts` file with actual types from your database schema.

## Build Notes

The project is configured with `typescript.ignoreBuildErrors: true` in `next.config.mjs` to allow builds without Supabase types. Once you generate the types, you can:

1. Remove or set to `false`: `ignoreBuildErrors`
2. Run `bun run type-check` to verify all types
3. Fix any remaining type issues

## Environment Variables Checklist

Before deploying, ensure all environment variables are set:

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `UPSTASH_REDIS_REST_URL`
- [ ] `UPSTASH_REDIS_REST_TOKEN`
- [ ] `KALSHI_API_BASE_URL`
- [ ] `KALSHI_API_KEY_ID`
- [ ] `KALSHI_PRIVATE_KEY` (RSA private key)
- [ ] `CRON_SECRET` (generate a random string)

## First-Time Setup Steps

1. **Create Supabase Project**
   - Go to https://supabase.com
   - Create new project
   - Copy URL and keys

2. **Run Database Migrations**

   ```bash
   cd supabase
   supabase db push
   ```

3. **Create Upstash Redis**
   - Go to https://upstash.com
   - Create new Redis database
   - Copy REST URL and token

4. **Get Kalshi API Credentials**
   - Go to https://kalshi.com/api
   - Generate API key pair
   - Copy API Key ID and RSA Private Key

5. **Generate Supabase Types** (see above)

6. **Test Locally**

   ```bash
   bun dev
   ```

7. **Deploy to Vercel**
   ```bash
   vercel
   ```

## Known Limitations

### TypeScript Types

- Supabase types need to be generated after database setup
- Some API routes use `any` types temporarily
- Run type generation to get full type safety

### API Rate Limits

- ESPN API: Free tier has rate limits
- Kalshi API: Check your plan limits
- Redis: Monitor usage on Upstash dashboard

### Cron Jobs

- Require `CRON_SECRET` environment variable
- Only work on Vercel (not in local development)
- Test cron endpoints manually in development

## Testing Checklist

Before going live:

- [ ] Authentication works (signup/login)
- [ ] Games load and display correctly
- [ ] Bet creation works
- [ ] Watchlist functionality works
- [ ] Kalshi markets display
- [ ] Mobile responsive
- [ ] Images load properly
- [ ] Cron jobs configured in Vercel
- [ ] Analytics tracking works

## Performance Optimization

### After Deployment

1. **Monitor Vercel Analytics**
   - Check page load times
   - Monitor Core Web Vitals
   - Track user engagement

2. **Monitor Supabase**
   - Check database query performance
   - Monitor API usage
   - Review RLS policy performance

3. **Monitor Upstash Redis**
   - Check cache hit rates
   - Monitor memory usage
   - Adjust TTL values if needed

4. **Monitor Kalshi API**
   - Track API call volume
   - Check rate limit usage
   - Monitor market data freshness

## Troubleshooting

### Build Fails

- Check all environment variables are set
- Verify Supabase types are generated
- Check for ESLint errors

### Cron Jobs Not Running

- Verify `CRON_SECRET` is set in Vercel
- Check Vercel logs for errors
- Ensure cron schedule is correct in `vercel.json`

### Database Errors

- Verify RLS policies are enabled
- Check user authentication
- Review Supabase logs

### Redis Errors

- Verify Upstash credentials
- Check Redis instance is active
- Monitor rate limits

## Next Steps

1. Generate Supabase types
2. Test all features locally
3. Deploy to Vercel
4. Configure custom domain (optional)
5. Set up monitoring and alerts
6. Add more team logos if needed
7. Customize branding and colors

## Support Resources

- **Next.js Docs**: https://nextjs.org/docs
- **Supabase Docs**: https://supabase.com/docs
- **Upstash Docs**: https://docs.upstash.com
- **Kalshi API Docs**: https://kalshi.com/docs
- **Vercel Docs**: https://vercel.com/docs

---

**Remember**: This is a production-ready application, but it requires proper setup of all external services (Supabase, Upstash, Kalshi) before it will function correctly.
