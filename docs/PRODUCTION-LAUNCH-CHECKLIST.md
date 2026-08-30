# Production launch checklist

- [ ] Revoke the exposed OpenAI key and install a newly scoped server-side key.
- [ ] Add all six Vercel frontend values for Production and intended Preview branches.
- [ ] Configure required Supabase Edge secrets and run production env validation securely.
- [ ] Verify Resend sending domain, sender, reply-to, and controlled delivery.
- [ ] Configure Supabase Site URL, callback, reset, invite, magic-link, and OAuth allowlists.
- [ ] Prove ownership of all target domains and apply Vercel-provided DNS records.
- [ ] Keep `api.triggersplatform.com` unassigned or explicitly marked partial until the gateway exists.
- [ ] Validate HTTPS, canonical redirects, host-aware 404s, robots, and both sitemaps.
- [ ] Complete the remaining legacy wildcard-CORS migration.
- [ ] Configure protected cron/webhook secrets only for enabled consumers.
- [ ] Configure GitHub `e2e` environment and dedicated identities; keep mutation false outside its safe target.
- [ ] Run lint, typecheck, unit, build, audit, local database tests, browser smoke, and hosted E2E.
- [ ] Confirm no real secrets or credential files are tracked.
- [ ] Obtain explicit authorization before production promotion.
