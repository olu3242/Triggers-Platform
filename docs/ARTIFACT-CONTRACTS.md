# Artifact contracts

The first slice persists these schema-versioned artifacts:

- `TriggerAssessment.v1` — Atlas summary, problem, stakeholders, assumptions, proposed enrichment.
- `EvidencePack.v1` — claims, support classification, source URL/title, evidence strength, and missing evidence.
- `CommunitySignalSnapshot.v1` — read-only signals, sentiment, and confidence.
- `ValidationAssessment.v1` — recommendation, confidence, reasons, and evidence gaps.
- `RiskAssessment.v1` — Sentinel block, risk level, flags, and rationale.

Each artifact records its producer run, workflow execution, entity, schema/version, content, source references, correlation/causation lineage, finalization time, and idempotency key. `artifact_edges` records normalized `derived_from` relationships. Finalized artifacts cannot be updated or deleted; a later assessment must create another version.
