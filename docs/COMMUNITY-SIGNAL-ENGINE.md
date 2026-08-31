# Community Signal Engine

`trigger_votes` is the authoritative ordinary-signal ledger. A unique `(user_id, idea_id)` row permits one active `upward` or `try_again` signal. Clients use `cast_community_signal` and `retract_community_signal`; both derive the actor from `auth.uid()`, serialize same-user commands, and store idempotency receipts.

Database triggers recalculate `ideas.upward_triggers`, `try_again_triggers`, and `momentum_score`. The service-only `reconcile_community_signal_counts` repairs drift. Signals influence momentum but never set validation state. AI and Pulse consumers may observe emitted events but cannot write votes.

Events: `vote.upward_cast`, `vote.try_again_cast`, `vote.changed`, `vote.retracted`, and the existing `idea.momentum_changed`.
