# Automation Catalog

| Scenario | Event | Current actions | State |
|---|---|---|---|
| New idea discovery | `idea.submitted` | growth metric, activity, creator next action, delayed engagement check | Implemented in repository |
| Zero-engagement rescue | `idea.engagement_check_due` | database-verified zero-vote check, creator discoverability/refinement recommendation | Implemented in repository |
| Upward vote | `vote.upward_cast` | meaningful-vote metric and activity | Implemented |
| Try Again | `vote.try_again_cast` | metric and creator refinement recommendation | Implemented; aggregate feedback workflow pending |
| Momentum | `idea.momentum_changed` | metric | Implemented; configurable trending ranges pending |
| Conviction | `conviction.changed` | separate conviction metric | Implemented |
| Ordinary Trigger | `idea.triggered` | activation metric and squad-readiness next action | Implemented |
| Double Trigger | `idea.double_triggered` | metric and Prime Time preparation action | Implemented; lifecycle mutation remains in trusted voting RPC |
| Prime Time | `prime_time.scheduled/started/completed` | T-60/T-30/T-10 reminders, preparation and completion follow-through | Implemented in repository |
| Squad formation | `squad.member_joined` | join metric, onboarding next action, gated in-app welcome | Implemented; aggregate `squad.ready` rule pending |
| Execution momentum | milestone events | creation/completion metrics, accountable-owner and knowledge prompts | Implemented; existing escalation rules retained |
| Knowledge flywheel | `knowledge.published` | reusable-knowledge metric | Implemented; semantic related-Trigger linkage pending |
| Success story | `success_story.approved` | evidence/approval-gated metric from existing approval workflow | Implemented approval adapter; public story surface pending |
| Social propagation | `share.recorded` | measure explicit user-authorized share logs only | Implemented in repository |
| Referral activation | `referral.created/activated` | creation and activated-account metrics | Implemented; open attribution and later meaningful-action stages pending |
| Partner/sponsor | match/interest events | recommendation and authorized routing | Existing domain functions; pending event adapters |
| Dormant/digest | scheduled events | preference/cooldown-gated useful digest | Pending |

No row marked pending is reported as implemented or hosted-pass.
