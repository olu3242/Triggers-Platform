# Agent governance

The trust boundary is enforced by database privileges, RLS, immutable finalized artifacts, capability checks, and deterministic engine policy—not by prompt wording.

- Normal clients cannot insert or mutate runs, artifacts, policy decisions, usage, or audit records.
- Idea owners may inspect runs, artifacts, lineage, and policy outcomes for their own submissions; administrators may inspect all.
- Only `service_role` can call `finalize_agentic_validation`.
- A validated transition requires all five finalized artifact types, sufficient sourced evidence, and no Sentinel block.
- High or critical Sentinel risk fails closed.
- Agents never cast votes, alter community signals, approve their own evidence, or rewrite an original submission.
- Consequential future effects must use the existing approval system and human authorization.
