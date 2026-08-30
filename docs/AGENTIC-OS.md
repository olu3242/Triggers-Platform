# Triggers Agentic OS

The Agentic OS is a governed reasoning layer over the existing Workflow OS. Agents may recommend, classify, and produce durable artifacts; they do not own authoritative domain state.

The first production slice is:

`idea.submitted → Atlas → (Evidence ∥ Pulse) → Validation → Sentinel → ValidationEngine → idea.agentic_validation_state`

Workflow OS owns sequencing, leases, retries, cancellation, replay, and dead letters. `AgentRuntime` owns agent authorization, prompt resolution, structured output, artifact persistence, lineage, telemetry, and audit. `finalize_agentic_validation` is the deterministic engine boundary. The original idea fields and canonical `ideas.status` are never rewritten by an agent.

If AI Gateway credentials are unavailable, the runtime fails closed with transparent deterministic fallback artifacts and `needs_evidence`; it never invents citations.

## Foundation gap matrix

| Capability | Before | This slice |
|---|---|---|
| AgentRuntime | Partial, ad hoc run log | Shared runtime pipeline |
| AgentRegistry | Partial legacy catalog | Canonical active/reserved contracts |
| ArtifactRegistry | Missing | Versioned immutable artifacts + edges |
| AI Gateway | Missing | AI SDK 7 gateway abstraction with fail-closed fallback |
| PromptRegistry | Missing | Versioned active prompts |
| EvidenceEngine | Missing | EvidencePack contract and provenance gate |
| CommunityIntelligenceEngine | Partial metrics | Read-only Pulse snapshot |
| ValidationEngine | Partial approval fields | Service-role deterministic transition |
| Workflow OS | Present | Reused without parallel orchestration |
