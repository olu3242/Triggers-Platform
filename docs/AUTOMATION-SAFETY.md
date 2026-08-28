# Automation Safety

Every outbound action must answer: `WHY_THIS_USER`, `WHY_NOW`, and `WHAT_VALUE`.

## Enforced boundaries

- Domain lifecycle events are emitted by trusted database transitions or authenticated server endpoints, not arbitrary browser inserts.
- Workflow definitions, execution control, action effects, dead letters, and growth metrics are admin-readable and service-writable.
- Typed action allowlist fails closed on unknown actions.
- Event, execution, action, and effect idempotency prevent duplicate side effects on redelivery/restart.
- Retries are bounded and exponentially delayed; exhaustion creates a dead letter.
- Users can dismiss or complete only their own next-best actions.
- Voting, momentum, conviction, Double Trigger, Prime Time, governance, sponsorship, and permissions remain deterministic protected state.
- External social publication and squad enrollment require explicit user authorization.
- AI output is advisory/draft content only.

## Outbound controls implemented in the runtime

- evaluate allowlisted `notification_preferences` keys for the exact notification purpose;
- apply durable recipient/channel frequency windows and workflow cooldown metadata;
- deduplicate every effect by execution/action cause, not message text;
- include unsubscribe/control surfaces for email;
- never fabricate engagement, impact, urgency, or endorsements;
- retain a correlation ID and source evidence for every claim;
- avoid direct use of service-role secrets in browser code or logs.

The initial runtime seeds no email, bulk messaging, or automated social publication. Its only notification seed is a one-per-day, preference-gated in-app squad onboarding message. All other initial effects are internal metrics, activity, delayed events, reminders, agent tasks, and user-visible next-best actions.
