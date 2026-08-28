# E2E Convergence

Updated: 2026-08-28. This document records direct evidence from the `fix/e2e-convergence` work; older root-level reports are historical and non-authoritative. See `docs/RUNTIME-DATA-CONTRACT.md` for the canonical voting and lifecycle contract.

## Baseline matrix

| Check | Status | Failure observed | Classification | Fix required |
|---|---|---|---|---|
| `npm ci` | PASS | Initial sandbox spawn denial; unrestricted clean install passed | TEST_ENVIRONMENT | No product fix |
| `npm run lint` | PASS_WITH_WARNINGS | Baseline: 148 errors and 45 warnings | CODE_GAP | Core path is strict; 157 legacy warnings remain visible |
| `npm run typecheck` | PASS | Baseline schema/import/unused drift | CODE_GAP | Fixed |
| `npm run build` | PASS | Initial sandbox spawn denial; production build then passed | TEST_ENVIRONMENT | No product fix |
| `npm run test:run` | PASS | No baseline test stack | TEST_GAP | Vitest added; 24 tests pass |
| `npm run test:e2e` | PASS | No baseline E2E stack | TEST_GAP | Playwright added; 9 local tests pass |
| Hosted golden path | BLOCKED | Preview is Ready but Vercel Deployment Protection requires team login; no dedicated users; Supabase CLI session unauthorized | HOSTED_GAP / CREDENTIAL_GAP | Provide a preview bypass or public test domain, restore Supabase access, and configure the `e2e` GitHub Environment |

Repository baseline was `main` at `9ac53052ec8770d26bb945b980b31cddde0bda02`. The repository contains 65 forward migrations after this change and 60 deployable Edge Function directories (excluding `_shared`).

## Environment contract

| Variable | Used by | Boundary | Required | Local | Hosted |
|---|---|---|---|---|---|
| `VITE_SUPABASE_URL` | frontend | client/public | yes | present | Vercel production configured |
| `VITE_SUPABASE_ANON_KEY` | frontend | client/public | yes | present | Vercel production configured |
| `SUPABASE_URL` | Edge Functions | server | yes | managed by Supabase | required |
| `SUPABASE_ANON_KEY` | Edge Functions | server | yes | managed by Supabase | required |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions | server/secret | yes | not client-exposed | required |
| `OPENAI_API_KEY` | AI/search functions | server/secret | feature-dependent | unverified | required for AI |
| `RESEND_API_KEY` | email function | server/secret | feature-dependent | unverified | required for email |
| `E2E_BASE_URL` | Playwright | test runner | hosted tests | optional locally | required |
| `E2E_ALLOW_MUTATIONS` | Playwright | test runner | hosted mutations | false | must be true |
| `E2E_USER_A_EMAIL` / `E2E_USER_A_PASSWORD` | Playwright | protected test secret | hosted auth | absent | required |

All browser Edge Function requests now use the restored session access token. The anon key remains an `apikey` header/public bootstrap credential and is never used to impersonate a user.

## Supabase equivalence

```text
PROJECT_REF=scpnhuqmmujlnaonlbxw
REPO_MIGRATIONS=65
HOSTED_MIGRATIONS=UNKNOWN_CREDENTIAL_GAP
MIGRATION_DRIFT=UNKNOWN_CREDENTIAL_GAP
REPO_FUNCTIONS=60
HOSTED_FUNCTIONS=UNKNOWN_CREDENTIAL_GAP
FUNCTION_DRIFT=UNKNOWN_CREDENTIAL_GAP
RLS_STATUS=REPOSITORY_POLICIES_PRESENT_HOSTED_UNVERIFIED
```

The CLI control-plane request returned `Unauthorized`; no hosted migration, secret, or function change was attempted after that result. Apply the repository migrations in timestamp order before deploying the hardened functions.

## Voting convergence

- `trigger_votes` is the only ordinary Upward/Try Again automation source. The obsolete duplicate trigger and legacy `votes` automation triggers are removed by the forward repair migration.
- Momentum counters are recomputed from persisted vote rows; ordinary activation uses `innovation_triggers` and current activity columns.
- Conviction votes call the atomic `cast_conviction_vote()` RPC. Browser policies that previously permitted direct wallet, aggregate, and Prime Time mutation are removed.
- Double Trigger is a row-locked, idempotent false-to-true transition. Its detector requires internal service-role or verified admin identity.
- Community query failures now render an ERROR state with Retry and never masquerade as EMPTY.
- Direct authenticated policies that allowed forged lifecycle notifications and arbitrary innovation-trigger creation/update are removed.

## Security convergence

- Legal acceptance derives `user_id` from the verified JWT.
- The old parameterized profile-sync RPC is revoked from authenticated users; `ensure_current_user_profile()` can only sync `auth.uid()`.
- AI scoring authenticates the caller and never fabricates a default score when credentials/provider calls fail.
- Squad invite responses derive the recipient from the JWT.
- Squad invitations require trigger ownership or admin status.
- Milestone completion requires squad membership or admin status.
- Stage approval and sponsorship commitment approval require admin status.
- Internal stage execution recognizes the service-role token only in server-to-server execution.
- Anonymous `/admin/users` browser smoke confirms that the user-management UI is not rendered. Database/RPC-level hosted denial remains unverified.

## Hosted E2E contract

Preview deployment `dpl_9fiyaG3GH4nJYPqK3oYxskRmHT6q` is **Ready** at `https://triggers-platform-ckhtr908n-eduradiusllc.vercel.app`. All nine SPA routes return HTTP 200, but an unauthenticated browser receives Vercel's `Login – Vercel` protection page. The application UI and authenticated persistence path therefore remain unverified on this preview. Production was not deployed or changed.

Create a non-production/dedicated test deployment and GitHub Environment named `e2e` with:

```text
E2E_BASE_URL
E2E_ALLOW_MUTATIONS=true
E2E_USER_A_EMAIL
E2E_USER_A_PASSWORD
```

Run the `Hosted E2E certification` workflow. Missing configuration fails the manual workflow with `SKIPPED_ENVIRONMENT` or `SKIPPED_CREDENTIAL`; it is never reported as green. A complete two-user lifecycle still requires dedicated USER_A/USER_B data and is a tracked `TEST_GAP` until the hosted Supabase project is accessible.

## Remaining evidence-based gaps

- `CREDENTIAL_GAP`: Supabase CLI/API access is unauthorized; hosted migrations, RLS, RPCs, functions, secrets, and persisted records cannot be certified.
- `TEST_GAP`: no dedicated USER_A/USER_B credentials or safe cleanup target exist, so signup, legal acceptance, idea persistence, cross-user vote, trigger transition, squad acceptance, and milestone persistence are not hosted-proven.
- `HOSTED_GAP`: preview deployment `dpl_9fiyaG3GH4nJYPqK3oYxskRmHT6q` is Ready and all tested paths return HTTP 200, but team-level Vercel Deployment Protection prevents unauthenticated browser certification. A bypass token or public test domain is required.
- `CODE_GAP`: 157 legacy lint warnings remain outside the strict golden-path file set.
- `SECURITY_GAP`: repository review hardened the golden path, but all 60 Edge Functions still require a full per-function authorization review against hosted configuration.
- `CREDENTIAL_GAP`: Google OAuth, OpenAI, Resend, and provider configuration are not observable from this workspace.

Production readiness is **NO-GO** until hosted database equivalence and the persisted two-user golden path pass.
