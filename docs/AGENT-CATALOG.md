# Agent catalog

`agent_registry` is the single source of truth. Each active entry contains its engine, artifacts, tools, capabilities, risk ceiling, approval policy, timeout, retry policy, prompt key, and active version.

Active in this slice: Atlas, Evidence, Pulse, Validation, and Sentinel. Reserved as inactive: Blueprint, Quinn, Bridge, Piper, Orion, Aurora, Nova, and Hermes.

Capability enforcement is code-level and precedes every run. Pulse is read-only with respect to community data. Validation and Sentinel only write artifacts. No agent has a capability that mutates authoritative idea state.
