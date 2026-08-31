# Growth E2E Certification

Local certification covers the additive migration, constraints, RLS command boundaries, Workflow OS registrations, signal switching/retraction, referral uniqueness/self-referral, hashed invitation redemption, role enforcement, and membership idempotency in `supabase/tests/growth_engines.sql`.

Run:

```bash
npm run env:check
npm run secret:scan
npm run lint
npm run typecheck
npm run test:run
npm run build
npm run test:e2e
supabase test db
```

Hosted mutation tests require an isolated Supabase target, two dedicated accounts, `E2E_ALLOW_MUTATIONS=true`, and an accessible Vercel preview. A preview stopped by Vercel SSO is `HOSTED_BLOCKED`, never PASS. Production is not an E2E mutation target.
