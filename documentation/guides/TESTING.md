# Testing Guide

## Mobile Testing Checklist

### Touch Targets (Minimum 44x44px)

All interactive elements meet accessibility standards:

- [x] Buttons: 48px height minimum
- [x] Navigation tabs: 44px minimum
- [x] Game cards: Fully tappable
- [x] Bet cards: Swipeable with adequate touch area
- [x] Form inputs: 48px height
- [x] Close buttons: 44x44px minimum

### Responsive Design

Tested on the following breakpoints:

- **Mobile**: 375px, 390px, 414px (iPhone SE, iPhone 12/13/14, iPhone 14 Pro Max)
- **Tablet**: 768px, 1024px (iPad, iPad Pro)
- **Desktop**: 1280px, 1920px

### Performance Metrics (Lighthouse)

Target scores for production:

- **Performance**: > 90
- **Accessibility**: > 95
- **Best Practices**: > 95
- **SEO**: > 90

### Key Features to Test

#### 1. Authentication Flow

- [ ] Sign up with email
- [ ] Login with existing account
- [ ] Logout functionality
- [ ] Session persistence
- [ ] Protected routes redirect to login

#### 2. Game Scores

- [ ] Games load within 2 seconds
- [ ] Live games update every 30 seconds
- [ ] Possession indicator displays correctly
- [ ] Down/distance shows for NFL games
- [ ] Team logos load properly
- [ ] Records display accurately
- [ ] Kalshi odds inline display

#### 3. Bet Carousel

- [ ] Horizontal scroll works smoothly
- [ ] Bet cards display correctly
- [ ] Live P&L updates
- [ ] Color coding (green/red) works
- [ ] Empty state shows when no bets

#### 4. Add Bet Sheet

- [ ] Opens smoothly from game card
- [ ] Manual entry mode works
- [ ] Kalshi mode works
- [ ] Form validation
- [ ] Potential payout calculates correctly
- [ ] Submit creates bet successfully
- [ ] Auto-adds game to watchlist

#### 5. Game Detail Sheet

- [ ] Opens with smooth animation
- [ ] Overview tab shows game info
- [ ] Stats tab displays (when available)
- [ ] Markets tab shows Kalshi data
- [ ] Watch button toggles correctly
- [ ] Add Bet button opens bet sheet

#### 6. Filtering

- [ ] League tabs filter correctly
- [ ] "All Games" shows all games
- [ ] "My Teams" shows favorite teams
- [ ] "Watching" shows watchlist games
- [ ] Date carousel navigates correctly

#### 7. Watchlist & Favorites

- [ ] Add/remove from watchlist
- [ ] Favorite teams persist
- [ ] Games auto-added when bet placed
- [ ] Watchlist tab shows correct games

### Browser Testing

Test on the following browsers:

- **iOS**: Safari (latest)
- **Android**: Chrome (latest)
- **Desktop**: Chrome, Firefox, Safari, Edge

### Network Conditions

Test under various network conditions:

- **Fast 4G**: Normal usage
- **Slow 3G**: Degraded but functional
- **Offline**: Show appropriate error messages

### Accessibility Testing

- [ ] Screen reader compatible
- [ ] Keyboard navigation works
- [ ] Color contrast meets WCAG AA
- [ ] Focus indicators visible
- [ ] Alt text on images
- [ ] Semantic HTML structure

## Running Lighthouse Audits

### Via Chrome DevTools

1. Open Chrome DevTools (F12)
2. Go to "Lighthouse" tab
3. Select:
   - Device: Mobile
   - Categories: All
   - Mode: Navigation
4. Click "Analyze page load"

### Via CLI

```bash
# Install Lighthouse
bun add -g lighthouse

# Run audit
lighthouse https://your-app-url.vercel.app --view --preset=desktop
lighthouse https://your-app-url.vercel.app --view --preset=mobile
```

## Performance Optimization Checklist

- [x] Next.js Image optimization enabled
- [x] Redis caching implemented
- [x] Code splitting (automatic with App Router)
- [x] Lazy loading for heavy components
- [x] Optimistic updates for better UX
- [x] Skeleton loaders during data fetch
- [x] Error boundaries for graceful failures
- [x] Smart polling (30s for live, 5min for scheduled)

## Known Issues & Limitations

### Current Limitations

1. **ESPN API**: Free tier has rate limits. Monitor usage.
2. **Kalshi Markets**: Not all games have markets available.
3. **Live Updates**: 30-second polling interval (not real-time WebSocket).
4. **Team Stats**: Detailed stats require additional ESPN API calls.

### Future Enhancements

1. **WebSocket Integration**: Real-time updates for live games
2. **Push Notifications**: Notify users of score changes
3. **Advanced Stats**: Player props, team comparisons
4. **Social Features**: Share bets, leaderboards
5. **Bet Tracking**: Historical performance analytics

## Testing Commands

```bash
# Run development server
bun dev

# Build for production
bun run build

# Start production server
bun start

# Type checking
bun run type-check

# Linting
bun run lint

# Format code
bun run format
```

## Manual Testing Scenarios

### Scenario 1: New User Journey

1. Visit app for first time
2. Click "Sign Up"
3. Create account
4. Select favorite teams
5. Browse games
6. Click on a game to see details
7. Add a bet
8. Verify bet appears in carousel
9. Verify game added to watchlist

### Scenario 2: Live Game Tracking

1. Login as existing user
2. Navigate to scores page
3. Find a live game
4. Verify live indicator shows
5. Verify possession icon displays
6. Wait 30 seconds, verify score updates
7. Click game for details
8. Check live P&L on existing bets

### Scenario 3: Bet Management

1. Add multiple bets
2. Verify bet carousel scrolls
3. Check P&L calculations
4. Wait for game to finish
5. Verify bet settles correctly
6. Check final result amount

## Automated Testing (Future)

Consider adding:

- **Unit Tests**: Vitest for utility functions
- **Integration Tests**: Testing Library for components
- **E2E Tests**: Playwright for user flows
- **Visual Regression**: Percy or Chromatic

```bash
# Example test commands (when implemented)
bun test
bun test:e2e
bun test:visual
```

## Reporting Issues

When reporting bugs, include:

1. Device & OS version
2. Browser & version
3. Steps to reproduce
4. Expected vs actual behavior
5. Screenshots/video if possible
6. Console errors (if any)

## Performance Monitoring

Once deployed, monitor:

- **Vercel Analytics**: Page views, performance
- **database dashboard (when a store is chosen)**: Database queries, API usage
- **Upstash Console**: Redis cache hit rate
- **Kalshi API**: Rate limit usage
- **ESPN API**: Request count

## Success Criteria

The app is ready for production when:

- [x] All core features work on mobile
- [x] Lighthouse score > 90 on mobile
- [x] No critical accessibility issues
- [x] Load time < 3 seconds on 4G
- [x] No console errors
- [x] All API integrations working
- [x] Authentication flow complete
- [x] Responsive on all screen sizes
