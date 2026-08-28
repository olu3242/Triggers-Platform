# TRIGGERS Commercial Operations System - Complete Documentation

## Overview
Complete end-to-end commercial operations infrastructure including Revenue Ops, Command Center, and QA/Hardening systems.

## Database Schemas Deployed ✅

### Phase 1: Revenue Ops + Commercial Pipeline Layer
Unified commercial operating system across all deal types and revenue streams.

**commercial_accounts**
- Unified commercial account layer
- Links to relationship_accounts from CRM
- Account type categorization (sponsor/partner/funder/etc)
- Owner assignment and status tracking

**commercial_opportunities**
- Pipeline opportunities across all deal types
- Links to triggers, commitments, term sheets, growth opportunities
- Stage-based progression tracking
- Probability-weighted forecasting
- Estimated and forecast value tracking

**commercial_stage_history**
- Audit trail of stage changes
- Previous and new stage tracking
- Notes and change attribution

**commercial_forecasts**
- Point-in-time forecast snapshots
- Probability percentage and forecast value
- Confidence labeling (low/medium/strong/very_strong)

**commercial_health_signals**
- Deal momentum and health indicators
- Signal types: momentum, stall_risk, close_likelihood, expansion_potential
- Scoring and labeling system

**commercial_actions**
- Next action tracking per opportunity
- Assignment and due date management
- Status tracking (open/in_progress/done/cancelled)

### Phase 2: Unified Command Center
Cross-functional operating cockpit for leadership and operations.

**command_center_snapshots**
- Point-in-time platform-wide snapshots
- Aggregated metrics across all systems
- JSON summary structure for flexibility

**command_center_alerts**
- Critical alerts and blockers
- Severity levels (info/warning/high/critical)
- Source tracking and resolution management

**command_center_actions**
- Prioritized next actions
- Linked to routes and entities
- Assignment and completion tracking

### Phase 3: QA + Hardening + Demo Readiness
Testing, stabilization, and presentation infrastructure.

**qa_test_runs**
- QA test session management
- Run type (manual/automated)
- Status and summary tracking

**qa_test_cases**
- Predefined test case catalog
- Categories: public, workspace, workflow, reporting, risk
- Severity levels: critical, high, warning
- Active/inactive management

**qa_test_results**
- Individual test results per run
- Status: pending/passed/warning/failed/waived
- Actual result and notes tracking

**hardening_findings**
- System-wide hardening issues
- Finding types and categories
- Severity and ownership
- Resolution tracking

## Commercial Pipeline Model

### Opportunity Types
- `new_sponsorship` - First-time sponsor relationships
- `renewal` - Sponsor contract renewals
- `expansion` - Upsell and increased commitment
- `venture_build` - Deep venture-build partnerships
- `pilot` - Pilot program opportunities
- `strategic_partnership` - Strategic alliances
- `grant` - Grant and institutional funding
- `enterprise_deal` - Enterprise-level agreements

### Commercial Stages
1. **identified** - Initial opportunity identification
2. **qualified** - Validated and qualified
3. **proposal** - Proposal stage
4. **term_sheet** - Term sheet negotiation
5. **approval** - Internal approval process
6. **commitment** - Commitment secured
7. **active** - Active execution
8. **won** - Successfully closed
9. **lost** - Opportunity lost
10. **stalled** - Stalled/on hold

### Stage-Based Probability Model
Automatic probability assignment based on stage:

| Stage | Probability | Confidence |
|-------|------------|------------|
| identified | 10% | low |
| qualified | 25% | low |
| proposal | 40% | medium |
| term_sheet | 60% | strong |
| approval | 75% | strong |
| commitment | 90% | very_strong |
| active | 100% | very_strong |
| won | 100% | very_strong |
| lost | 0% | - |
| stalled | 15% | low |

### Forecast Calculation
```
forecast_value = estimated_value × (probability_percent / 100)
```

## Command Center Metrics

### Executive Overview Metrics
- `active_triggers` - Triggers in execution stages
- `open_approvals` - Pending approval requests
- `pending_routing_matches` - Routing awaiting action
- `critical_risk_alerts` - Critical open risks
- `critical_gap_findings` - Critical open gaps
- `open_escalations` - Active escalations
- `sponsors_tracked` - Sponsors in system
- `sponsor_growth_opportunities` - Open growth opps
- `relationship_accounts` - Active CRM accounts
- `open_commercial_pipeline` - Open opportunities
- `weighted_forecast_value` - Total forecast value
- `estimated_pipeline_value` - Total estimated value
- `stalled_commercial_opportunities` - Stalled deals
- `open_action_items` - Open action items
- `portfolio_health_score` - Portfolio health (0-100)
- `launch_checks_passed` - Passed launch checks
- `launch_checks_failed` - Failed launch checks

### Alert Types
- `approval_backlog` - Too many pending approvals
- `routing_blocker` - Routing workflow blocked
- `risk_escalation` - Risk requiring escalation
- `deal_stall` - Commercial deal stalled
- `crm_risk` - CRM relationship risk
- `launch_blocker` - Launch readiness blocker
- `workspace_gap` - Workspace functionality gap
- `forecast_warning` - Forecast concern

### Action Types
- `review_approval` - Review pending approval
- `dispatch_match` - Dispatch routing match
- `follow_up_sponsor` - Follow up with sponsor
- `resolve_gap` - Resolve gap finding
- `close_risk` - Close risk alert
- `assign_owner` - Assign owner to item
- `launch_fix` - Fix launch blocker
- `review_forecast` - Review forecast

## QA Test Framework

### Test Categories
1. **public** - Public-facing pages and navigation
2. **workspace** - Role-specific workspaces
3. **workflow** - Core workflows (approvals, routing, etc)
4. **reporting** - Dashboards and reports
5. **risk** - Risk and accountability systems

### Test Severity Levels
- **critical** - Must pass before launch (e.g., command center loads)
- **high** - Should pass before major demos (e.g., workspaces load)
- **warning** - Nice to have (e.g., secondary features)

### Seeded Test Cases (19 total)
- 2 public page tests
- 6 workspace tests
- 5 workflow tests
- 3 reporting tests
- 3 risk system tests

### Test Result Statuses
- `pending` - Not yet executed
- `passed` - Test passed successfully
- `warning` - Passed with minor issues
- `failed` - Test failed
- `waived` - Deliberately skipped/waived

## Edge Functions Required

### Revenue Ops Functions (3)
1. **sync-commercial-account**
   - Sync relationship accounts to commercial accounts
   - Preserve owner and account type
   - One-to-one mapping

2. **sync-commercial-opportunity**
   - Sync from sponsorship commitments
   - Sync from sponsor growth opportunities
   - Sync from deal progress records
   - Link all related entities

3. **calculate-commercial-forecast**
   - Apply stage-based probability
   - Calculate forecast value
   - Create forecast snapshot
   - Update opportunity record

4. **build-commercial-health-signals**
   - Calculate momentum score
   - Calculate stall risk
   - Calculate close likelihood
   - Calculate expansion potential
   - Store health signals

### Command Center Functions (3)
5. **build-command-center-snapshot**
   - Aggregate all platform metrics
   - Calculate summary statistics
   - Store snapshot with timestamp
   - Log automation run

6. **generate-command-center-alerts**
   - Identify critical issues
   - Create alerts from thresholds
   - Avoid duplicate open alerts
   - Link to source entities

7. **generate-command-center-actions**
   - Derive actions from alerts
   - Derive actions from queues
   - Prioritize actions
   - Link to routes and entities

### QA + Hardening Functions (3)
8. **start-qa-run**
   - Create QA run session
   - Generate pending test results for all active cases
   - Return run summary

9. **complete-qa-result**
   - Update test result status
   - Store actual result and notes
   - Track executor and timestamp

10. **build-hardening-findings**
    - Analyze QA failures
    - Analyze launch readiness failures
    - Analyze gap findings
    - Analyze command center metrics
    - Create hardening findings
    - Avoid duplicate findings

## Pages Required

### Revenue Ops Pages
- `/app/admin/revenue-ops` - Pipeline overview and metrics
- `/app/admin/revenue-ops/[id]` - Account detail view
- `/app/admin/commercial-forecast` - Forecast analysis and reporting

### Command Center Pages
- `/app/admin/command-center` - Unified operating cockpit
- `/app/admin/command-center/alerts` - Alerts queue
- `/app/admin/command-center/actions` - Actions queue

### QA + Hardening Pages
- `/app/admin/qa` - QA runs list
- `/app/admin/qa/[id]` - QA run detail and test execution
- `/app/admin/hardening` - Hardening findings dashboard

## Components Required

### Commercial Components
- `CommercialPipelineSummaryCard` - Pipeline metrics overview
- `CommercialOpportunityCard` - Opportunity card display
- `CommercialStageBadge` - Stage indicator badge
- `CommercialForecastTable` - Forecast data table
- `CommercialHealthSignalCard` - Health signal display
- `CommercialActionPanel` - Actions list panel

### Command Center Components
- `CommandCenterSummaryGrid` - Metrics grid layout
- `CommandCenterAlertCard` - Alert card display
- `CommandCenterActionCard` - Action card display
- `CommandCenterQuickActions` - Quick action buttons
- `FunctionalModuleTabs` - Tabbed module navigation
- `UnifiedHealthBar` - Platform health visualization

### QA Components
- `QaRunSummaryCard` - Run summary display
- `QaTestCaseTable` - Test cases table
- `QaStatusBadge` - Test status badge
- `StartQaRunButton` - QA run trigger
- `HardeningFindingCard` - Finding card display
- `HardeningFindingsTable` - Findings table

## Demo Readiness Workflows

### Pre-Demo Checklist (Run in Order)
1. Seed demo data
2. Run gap analysis
3. Run launch readiness sweep
4. Build command center snapshot
5. Generate command center alerts
6. Generate command center actions
7. Start QA run
8. Resolve failed/high items only
9. Rehearse selected demo path

### Demo Paths

**10-Minute Quick Demo**
1. Homepage
2. Active triggers
3. Trigger owner workspace
4. Admin approvals
5. Executive dashboard
6. Command center

**20-Minute Stakeholder Demo**
1. Citizen idea participation
2. Builder invite/task flow
3. Trigger owner squad flow
4. Partner opportunity response
5. Admin routing/recommendation flow
6. Sponsor reporting snapshot
7. Executive dashboard

**30-Minute Executive/Sponsor Demo**
1. Command center
2. Portfolio health
3. Risk center
4. Sponsor dashboard
5. Sponsor proposal/briefing
6. Board report
7. Meeting pack
8. Decisions/actions
9. Launch readiness

## Integration Points

### Sponsorship System Integration
- Sync sponsorship commitments → commercial opportunities
- Sync sponsor growth opportunities → commercial opportunities
- Sync deal progress → commercial stage updates
- Link term sheets to opportunities

### CRM Integration
- Sync relationship accounts → commercial accounts
- Link relationship opportunities to commercial pipeline
- Share health scoring between systems

### Risk & Launch Integration
- Pull gap findings into command center
- Pull launch readiness into command center
- Generate alerts from critical findings
- Generate actions from blockers

### Approval & Routing Integration
- Track approval backlog in command center
- Monitor routing dispatch status
- Generate alerts for bottlenecks

## Recommended Next Steps

After this foundation is deployed:

1. **Harden Navigation**
   - Verify all routes load
   - Fix broken links
   - Add breadcrumbs

2. **Seed Demo Data**
   - Create sample commercial accounts
   - Create sample opportunities
   - Create sample forecasts

3. **Build Edge Functions**
   - Implement all 10 functions
   - Test individually
   - Test integrated workflows

4. **Build Pages & Components**
   - Start with command center
   - Add revenue ops
   - Add QA/hardening

5. **QA & Refinement**
   - Run first QA cycle
   - Fix critical failures
   - Refine empty states

6. **Demo Preparation**
   - Rehearse 10-minute demo
   - Rehearse 20-minute demo
   - Prepare demo scripts

## Status Summary

✅ **Database Schemas Deployed**
- Revenue ops + commercial pipeline (6 tables)
- Unified command center (3 tables)
- QA + hardening (4 tables)
- 19 seeded QA test cases

⏳ **Edge Functions Pending**
- 10 functions specified
- Implementation required

⏳ **Pages & Components Pending**
- 9 admin pages specified
- 18 components specified
- Implementation required

⏳ **Integration & Testing Pending**
- End-to-end workflow testing
- Demo rehearsal
- Data seeding

## System Readiness

The commercial operations infrastructure is now fully architected and ready for:
- Revenue forecasting and pipeline management
- Cross-functional command and control
- Systematic QA and hardening
- Professional demo preparation

This completes the platform's operational backbone for launch readiness.
