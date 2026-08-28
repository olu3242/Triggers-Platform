# Runtime and Data Contract

Updated: 2026-08-28. This is the repository contract for the current convergence branch. Secrets and credential values are intentionally omitted.

## Runtime boundaries

| Surface | Canonical implementation | Persistence | Browser authority |
|---|---|---|---|
| Authentication/profile | Supabase Auth + `public.users`; `on_auth_user_created` and `ensure_current_user_profile()` | Hosted PostgreSQL | Own session and own profile only |
| Trigger submission | `src/services/ideaSubmission.ts::submitIdea` | `ideas` | Insert own row; success requires returned persisted id |
| Community | `GlobalInnovationFeed` | Read `ideas` | Read/filter; explicit loading, error, empty, and data states |
| Ordinary voting | `VoteButtons` -> `trigger_votes` -> `update_idea_momentum()` | Vote row plus derived idea counters | Insert one own Upward/Try Again vote per idea |
| Conviction voting | `persistConvictionVote` -> `cast_conviction_vote()` | Wallet, transaction, `idea_votes`, conviction aggregate | Invoke authenticated RPC only |
| Double Trigger | `activate_double_trigger()` / `process_double_triggers()` | Idea lifecycle, conviction lifecycle, Prime Time, notifications | Read only; no direct lifecycle writes |
| Prime Time | `prime_time_events` | Hosted PostgreSQL | Read only |

The historical `votes` table and `ideas.votes` count are not an automation source. The removed workflow `triggers` table is not the innovation-trigger lifecycle table. `innovation_triggers` is the ordinary activation record.

## Voting invariants

### Ordinary voting

- Canonical table: `trigger_votes`.
- Values: `upward` and `try_again`.
- Uniqueness: one row per `(user_id, idea_id)`.
- Derived values: `upward_triggers`, `try_again_triggers`, and `momentum_score = upward - try_again`.
- Ordinary activation: momentum at least 50, impact score at least 70, current status `submitted`.
- Side effects are idempotent: one `innovation_triggers` row is created only when none exists; one activation activity is emitted by the transition.
- The obsolete `on_vote_inserted` automation is removed because it referenced the deleted workflow table and obsolete activity/notification columns.

### Conviction voting and Double Trigger

- Canonical vote table: `idea_votes`; wallet: `vote_credits`; ledger: `credit_transactions`.
- Each request casts 1–10 votes. Cost is `vote_count²`; reputation and active category delegation influence are calculated inside the database transaction.
- Wallet lock, debit, ledger insert, vote upsert, aggregate recomputation, and lifecycle check are atomic.
- Browsers cannot insert/update wallets, ledgers, conviction votes, conviction aggregates, Prime Time events, or protected idea lifecycle fields directly.
- Browsers also cannot forge lifecycle notifications or create/update `innovation_triggers`; trusted database functions and service-role workers own those side effects.
- Threshold comes from `idea_conviction.double_trigger_threshold` (default 2000), not from browser state.
- Double Trigger locks the idea row and only transitions `false -> true`. That transition schedules at most one Prime Time event and emits one notification wave to the submitter and distinct voters.
- The detector Edge Function accepts only a service-role internal call or a verified admin and delegates the mutation to `process_double_triggers()`.

## Environment matrix

| Name | Scope | Secret | Required for |
|---|---|---:|---|
| `VITE_SUPABASE_URL` | Vite/browser | no | Frontend runtime |
| `VITE_SUPABASE_ANON_KEY` | Vite/browser | no | Frontend runtime |
| `SUPABASE_URL` | Edge Functions | no | Server Supabase client |
| `SUPABASE_ANON_KEY` | Edge Functions | no | JWT verification client |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions | yes | Trusted server mutations |
| `OPENAI_API_KEY` | Edge Functions | yes | AI features |
| `RESEND_API_KEY` | Edge Functions | yes | Email delivery |
| `E2E_BASE_URL` | Playwright/CI | no | Hosted E2E |
| `E2E_ALLOW_MUTATIONS` | Playwright/CI | no | Explicit hosted mutation opt-in |
| `E2E_USER_A_EMAIL` | Playwright/CI | sensitive | Hosted authenticated E2E |
| `E2E_USER_A_PASSWORD` | Playwright/CI | yes | Hosted authenticated E2E |

Only `VITE_*` values are bundled into the browser. E2E credentials belong in the protected GitHub `e2e` Environment, never in Vite or committed files.

## Deployment order and verification

1. Authenticate and link the intended Supabase project.
2. Compare hosted migration history with all repository migrations.
3. Apply `20260828000100_fix_trigger_submission_contract.sql`, then `20260828000200_converge_voting_lifecycle.sql` in timestamp order.
4. Deploy the hardened `detect-double-triggers` and `update-conviction-scores` functions.
5. Deploy the frontend preview with its public Supabase variables.
6. Run local certification and the hosted mutation workflow with a dedicated confirmed user.
7. Verify persisted idea, ordinary vote, momentum counters, conviction vote, wallet debit, and refresh survival through direct database reads or the authenticated UI.

## Current evidence and gaps

| Item | Status | Classification |
|---|---|---|
| Repository schema contract | Implemented | PASS_REPOSITORY |
| Typecheck/lint/unit | Green | PASS_LOCAL |
| Hosted migration equivalence | Unknown: CLI returned unauthorized | CREDENTIAL_GAP |
| Hosted persistence/voting | Not run without confirmed test credentials and applied migrations | CREDENTIAL_GAP / HOSTED_GAP |
| Preview browser access | Deployment Protection intercepts application UI | HOSTED_GAP |
| Full Edge Function authorization inventory | Not completed beyond previously hardened core and voting lifecycle functions | SECURITY_GAP |

No skipped or unreachable hosted check is a pass. Production readiness remains **NO-GO** until hosted migrations are equivalent and authenticated persisted ordinary and conviction votes pass after reload.
