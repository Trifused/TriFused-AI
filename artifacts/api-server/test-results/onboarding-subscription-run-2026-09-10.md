# Ten-account onboarding and annual subscription test

Run date: September 10, 2026 (America/Los_Angeles)

## Summary

- 10 of 10 requested Gmail aliases created active, verified accounts.
- 10 of 10 competitor grades persisted and linked to the correct account.
- 10 of 10 welcome emails were accepted by Resend and have provider IDs.
- 10 of 10 admin signup alerts were accepted by Resend and have provider IDs.
- 10 of 10 Stripe Checkout sessions completed in test mode.
- 10 of 10 Stripe subscriptions are active, have `livemode=false`, and are linked to the correct account.
- Stripe's managed webhook sync recorded the completed test checkouts.
- Custom application webhook linking was skipped because no custom Stripe webhook secret is configured. The authenticated `/api/link-purchase` success-page flow linked all ten purchases instead.

## Results

| Alias | Competitor | Score | Account | Grade linked | Welcome | Admin alert | Test checkout | Active test subscription |
|---|---|---:|---|---|---|---|---|---|
| tuser1 | hubspot.com | 85 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser2 | semrush.com | 83 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser3 | ahrefs.com | 79 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser4 | seoptimer.com | 78 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser5 | sitechecker.pro | 72 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser6 | woorank.com | 81 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser7 | seomator.com | 84 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser8 | webscore.ai | 64 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser9 | foglift.io | 87 | Pass | Pass | Pass | Pass | Pass | Pass |
| tuser10 | thehovi.com | 85 | Pass | Pass | Pass | Pass | Pass | Pass |

## Defects found and corrected

1. Bundled authentication routes failed at runtime because relative dynamic imports were resolved from the `dist` directory. Core local-auth dependencies now use static imports.
2. Magic-link and local-password sessions worked with `/api/auth/me` but were rejected by the shared authenticated-route middleware. The middleware now validates local sessions, checks the current account status, and supplies the canonical user claims expected by protected routes.

## Validation

- API TypeScript typecheck passed.
- API production build passed.
- API workflow restarted successfully after the fixes.
- Database reconciliation confirmed one website, one scan, one customer link, and one active non-live subscription per alias.
- Email reconciliation confirmed exactly one welcome and one new-account alert per alias, all with provider IDs.