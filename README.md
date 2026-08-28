# Triggers Platform

Triggers is a Vite/React frontend backed by Supabase tables, RPCs, Row Level Security, Auth, and Edge Functions.

## Local setup

1. Install Node.js 22 or newer.
2. Copy `.env.example` to `.env`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to browser-public values from the intended Supabase project.
4. Run `npm ci` and `npm run dev`.

The frontend validates both required variables at startup and fails with a configuration-specific error when either is absent. Never place a service-role key or provider secret in a `VITE_` variable.

## Certification commands

```text
npm ci
npm run lint
npm run typecheck
npm run build
npm run test:run
npx playwright install chromium
npm run test:e2e
```

Local E2E covers landing, authentication routes, legal/deep routes, the auth callback, and anonymous admin-route denial. Hosted mutation tests require a dedicated test deployment and explicit variables documented in [docs/E2E-CONVERGENCE.md](docs/E2E-CONVERGENCE.md).

## Supabase operations

Link the intended project, review drift, then apply the forward-only migration chain:

```text
supabase link --project-ref <project-ref>
supabase migration list --linked
supabase db lint --linked
supabase migration up --linked
supabase functions deploy <function-name>
```

Configure `OPENAI_API_KEY` and `RESEND_API_KEY` as Edge Function secrets. AI scoring returns a clear `CREDENTIAL_GAP` response when OpenAI is absent; idea creation remains persisted.

## Deployment

`vercel.json` supplies the SPA rewrite required for direct navigation. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel rather than committing them. The linked Vercel project is `eduradiusllc/triggers-platform`.

Historical root-level implementation and test reports are retained as historical context only; they are not current runtime certification.
