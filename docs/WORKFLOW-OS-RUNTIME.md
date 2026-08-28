# Workflow OS Runtime

Updated: 2026-08-28. Base: certified convergence commit `1b4ee83`. Branch: `feat/workflow-os-growth-runtime`.

## Discovery inventory

```text
EVENT_MODEL=NEW canonical domain_events envelope; prior repository had no durable domain-event table
WORKFLOW_MODEL=workflow_definitions, versioned and selected by event_type
TRIGGER_MODEL=explicit domain events emitted by database transition triggers; scheduled_jobs invokes worker
ACTION_MODEL=ordered workflow_actions with typed configuration, conditions, delay, and retry policy
EXECUTION_MODEL=workflow_executions + workflow_action_runs + workflow_effects
JOB_MODEL=existing scheduled_jobs and automation_runs retained; workflow-runtime added as a scheduled job
SCHEDULER=scheduled_jobs metadata plus external Supabase scheduler invocation; hosted schedule configuration unverified
RETRY_MODEL=bounded exponential backoff, action/workflow attempt limits, retrying state
DEAD_LETTER=workflow_dead_letters after attempts are exhausted
LOGGING=action runs, effects, automation_runs, structured errors, correlation_id across event/execution/effect
IDEMPOTENCY=unique event key, event/workflow execution key, action-run key, and transactional effect key
CURRENT_GAPS=hosted migration/deployment/scheduler not certifiable without Supabase access; partner/sponsor and dormant-user adapters remain staged
```

The repository originally created generic `workflows`, `triggers`, `actions`, `executions`, and `execution_logs` tables, then explicitly removed all five in `20260314223306_remove_workflow_tables.sql` because they modeled an unrelated automation product. Handwritten frontend types remained stale. The surviving automation platform consisted of:

- `scheduled_jobs` and coarse `automation_runs`;
- reminders, SLA rules, escalations, agent registry/runs/tasks;
- email queue and notification preferences;
- domain-specific squad, milestone, partner, sponsorship, social, referral, knowledge, and voting functions;
- a hard-coded Automation Center that did not query runtime state.

The new model extends those surviving assets. It does not restore the deleted generic trigger engine.

## Canonical event envelope

| Field | Meaning |
|---|---|
| `id` / `event_id` | Durable event identity |
| `event_type` | Namespaced domain fact such as `idea.submitted` |
| `occurred_at` / `available_at` | Fact time and earliest processing time |
| `actor_id` | Verified or database-derived actor |
| `entity_type` / `entity_id` | Subject of the fact |
| `correlation_id` | End-to-end trace identity |
| `causation_id` | Parent event for delayed/derived events |
| `payload` / `metadata` | Versioned non-secret context |
| `source` | Database trigger, trusted API, or Workflow OS |
| `schema_version` | Envelope version |
| `idempotency_key` | Globally unique delivery key |

`enqueue_domain_event()` atomically stores the event and selects the latest enabled version of every matching workflow. It is service-role-only; database event emitters are security-definer functions. Normal clients cannot fabricate lifecycle events.

## Runtime sequence

```text
domain transition
  -> enqueue_domain_event (dedupe + workflow selection)
  -> queued workflow_executions
  -> claim_workflow_executions (FOR UPDATE SKIP LOCKED + lease)
  -> condition evaluation
  -> ordered workflow action
  -> execute_workflow_action (transactional effect claim + side effect)
  -> action log
  -> succeeded | exponential retry | dead_letter | cancelled
  -> domain event processed
```

Supported trusted internal actions are `record_growth_event`, `create_activity`, three next-best-action variants (including a database-checked zero-engagement variant), `schedule_event`, `create_reminder`, `create_agent_task`, and preference/rate-limit-gated `create_notification`. Unknown action types fail closed and enter the retry/dead-letter path.

## Operations and security

- Runtime worker accepts the service-role token for scheduler calls or a verified admin session for manual drain.
- Admins can inspect definitions, events, executions, actions, effects, and dead letters through RLS.
- Creators can only read/update their own next-best actions.
- Claims use expiring worker leases and `SKIP LOCKED` to prevent concurrent execution.
- Side effects and their idempotency claim occur in one database transaction.
- Admin replay and cancellation are security-definer RPCs that verify `is_admin(auth.uid())`.
- Admin enable/disable is an audited database boundary rather than a client-side table mutation.
- Dry-run execution records a preview and cannot create effects.
- Notification delivery checks existing user preferences, enforces a recipient/channel window, and never performs an unsolicited social post.

## Initial events and workflows

Database emitters cover idea/vote/conviction/Double Trigger/Prime Time lifecycle facts plus squad joins, milestone transitions, knowledge publication, explicit social-share logs, referrals, invites, and evidence-approved success stories. Declarative workflows cover discovery, database-verified zero-engagement rescue, voting/refinement, momentum, conviction, agent-backed squad matching, timed Prime Time preparation, squad onboarding, milestone learning, knowledge, responsible sharing, referrals, and approved-story measurement.

Hosted equivalence, scheduler drift, and latency SLOs are not claimed until the migration and worker are deployed to an accessible Supabase project.
