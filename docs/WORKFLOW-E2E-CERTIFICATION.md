# Workflow OS E2E Certification

## Local evidence

| Layer | Evidence |
|---|---|
| Event policy | Unit coverage for declarative conditions and migration contract |
| Retry | Unit coverage for bounded exponential backoff |
| Timeout/error safety | Unit coverage for timeout and safe error normalization |
| Runtime schema | Forward migration defines envelope, selection, leases, execution states, effects, replay/cancel, and dead letter |
| UI | Real admin runtime table and creator next-best-action surface |
| Fresh database | All migrations through `20260828000400` apply on a clean local Supabase reset |
| Database behavior | 11 pgTAP checks pass, including enqueue/claim/effect idempotency and execution→knowledge→share→referral events |
| Worker boot | Local authenticated `workflow-runtime` invocation returned `ok=true` with a safe empty drain |
| Database lint | Zero errors; two pre-existing unused-parameter warnings remain in `trigger_signin_email` |

## Hosted acceptance contract

Hosted PASS requires persisted IDs for the entity, event, workflow execution, and side effects after reload. The intended chain is:

```text
idea -> discovery -> second-user vote -> momentum -> conviction -> Double Trigger
-> Prime Time -> squad -> milestone -> knowledge -> approved story -> authorized share
-> referral -> new user -> meaningful action
```

Required dedicated identities: creator USER_A, contributor USER_B, expert USER_C, and referral USER_D. Credentials must remain in the protected CI environment.

## Current result

```text
LOCAL_UNIT=30_PASS
LOCAL_TYPECHECK=PASS
LOCAL_LINT=PASS
LOCAL_BUILD=PASS
LOCAL_E2E=9_PASS
LOCAL_DATABASE_MIGRATIONS=PASS
LOCAL_DATABASE_PGTAP=11_PASS
LOCAL_EDGE_WORKER=PASS
DEPENDENCY_AUDIT=0_VULNERABILITIES
HOSTED_SCHEMA=SKIPPED_CREDENTIAL (Supabase CLI unauthorized)
HOSTED_WORKER=SKIPPED_CREDENTIAL
HOSTED_GOLDEN_PATH=SKIPPED_CREDENTIAL_AND_ENVIRONMENT
PRODUCTION_READY=NO
```

Skipped hosted tests are not PASS. To unblock, authenticate the Supabase CLI for the target project, link project `scpnhuqmmujlnaonlbxw`, apply migrations in timestamp order, deploy `workflow-runtime`, configure the scheduler, provide a Deployment Protection bypass/public test preview, and configure dedicated test users in the GitHub `e2e` Environment.
