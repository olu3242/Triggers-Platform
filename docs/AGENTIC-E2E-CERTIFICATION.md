# Agentic OS first-slice certification

## Automated evidence

- `src/services/agenticOs.test.ts`: deterministic validated, missing-evidence, Sentinel-block, bounded-confidence, least-privilege, registry, persistence, immutability, and Workflow OS integration contracts.
- `supabase/tests/agentic_os_validation.sql`: tables, active/reserved registry, prompts, workflow seed, engine privileges, and unauthenticated denial.
- `supabase/tests/workflow_os_runtime.sql`: existing submission fan-out updated to certify both Workflow OS consumers while preserving the trusted-action contract.
- Project lint, TypeScript, Vitest, production build, Supabase lint/pgTAP, and browser verification are the release gates.

## Expected paths

| Path | Durable result | State effect |
|---|---|---|
| Verified evidence, sufficient confidence, no block | Five artifacts, edges, policy/audit/event | `validated` |
| Missing or unsupported evidence | Five artifacts with explicit gaps | `needs_evidence` |
| Sentinel block/high risk | Risk artifact and blocking policy | `rejected`; never validated |
| Replay | Existing logical runs/artifacts/effect reused | no duplicate transition |
| Cancellation | Active check stops pending stages | no downstream artifact/final transition |
| Gateway unavailable | Honest fallback artifacts | `needs_evidence` |

Hosted certification must use a preview deployment and must not promote to production during this implementation slice.
