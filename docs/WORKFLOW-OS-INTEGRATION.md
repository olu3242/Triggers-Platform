# Workflow OS integration

The additive `agentic-trigger-validation` workflow subscribes to the existing durable `idea.submitted` domain event. Its single action delegates the internal five-stage graph to the shared AgentRuntime. This keeps Workflow OS responsible for the outer action lease, timeout, retry, cancellation, replay, action-run state, and dead letter.

The graph is Atlas, then Evidence and Pulse in parallel, then Validation, then Sentinel. Artifact handoffs are durable; agents never call one another. Only after all stages complete does the ValidationEngine update the separate `agentic_validation_state` projection and emit a correlated domain event.
