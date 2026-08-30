# Agent runtime

Every run follows one shared pipeline:

1. Confirm the Workflow OS execution is still running.
2. Resolve the canonical agent and authorize the requested capability.
3. Resolve the active prompt version.
4. Assemble bounded idea and artifact context.
5. Generate a schema-constrained output through Vercel AI Gateway, or use the explicit fail-closed fallback.
6. Persist one idempotent `agent_run` and finalized artifact.
7. Persist usage and audit telemetry.
8. Build normalized artifact edges.
9. Submit all five artifacts to the deterministic ValidationEngine.

Replay uses the existing Workflow OS execution identity and returns already-succeeded agent outputs. Cancellation is checked before each downstream stage. Workflow OS action retries and dead-letter handling remain authoritative.

Runtime configuration uses `AGENT_AI_MODEL` plus `AI_GATEWAY_API_KEY` or `VERCEL_OIDC_TOKEN`. No provider model is hardcoded.
