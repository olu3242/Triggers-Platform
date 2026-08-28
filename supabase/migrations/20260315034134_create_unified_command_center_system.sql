/*
  # Unified Command Center Pack

  ## Purpose
    Cross-functional operating cockpit that unifies execution, approvals, routing, sponsorship,
    CRM, revenue ops, forecasting, risk, and launch readiness into one leadership view.
    
  ## New Tables
    1. `command_center_snapshots` - Point-in-time platform-wide snapshots
    2. `command_center_alerts` - Critical alerts and blockers
    3. `command_center_actions` - Prioritized next actions
  
  ## Alert Types
    - approval_backlog
    - routing_blocker
    - risk_escalation
    - deal_stall
    - crm_risk
    - launch_blocker
    - workspace_gap
    - forecast_warning
  
  ## Action Types
    - review_approval
    - dispatch_match
    - follow_up_sponsor
    - resolve_gap
    - close_risk
    - assign_owner
    - launch_fix
    - review_forecast
  
  ## Severity Levels
    - info
    - warning
    - high
    - critical
*/

-- =====================================================
-- COMMAND CENTER SNAPSHOTS
-- =====================================================

create table if not exists command_center_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_label text,
  summary jsonb default '{}'::jsonb,
  created_at timestamp default now(),
  created_by uuid references users(id)
);

-- =====================================================
-- COMMAND CENTER ALERTS
-- =====================================================

create table if not exists command_center_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_type text not null,
  severity text default 'warning',
  title text not null,
  message text,
  source_type text,
  source_id uuid,
  status text default 'open',
  created_at timestamp default now(),
  resolved_at timestamp
);

-- =====================================================
-- COMMAND CENTER ACTIONS
-- =====================================================

create table if not exists command_center_actions (
  id uuid primary key default gen_random_uuid(),
  action_title text not null,
  action_type text not null,
  linked_route text,
  linked_entity_type text,
  linked_entity_id uuid,
  priority text default 'medium',
  status text default 'open',
  assigned_to uuid references users(id),
  created_at timestamp default now(),
  completed_at timestamp
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists command_center_snapshots_created_idx on command_center_snapshots(created_at desc);
create index if not exists command_center_alerts_status_idx on command_center_alerts(status);
create index if not exists command_center_alerts_severity_idx on command_center_alerts(severity);
create index if not exists command_center_actions_status_idx on command_center_actions(status);
create index if not exists command_center_actions_priority_idx on command_center_actions(priority);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table command_center_snapshots enable row level security;
alter table command_center_alerts enable row level security;
alter table command_center_actions enable row level security;

create policy "Admins can manage command center snapshots"
  on command_center_snapshots for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can view command center alerts"
  on command_center_alerts for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "System can create command center alerts"
  on command_center_alerts for insert
  to authenticated
  with check (true);

create policy "Admins can update command center alerts"
  on command_center_alerts for update
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can manage command center actions"
  on command_center_actions for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Assigned users can view their command center actions"
  on command_center_actions for select
  to authenticated
  using (assigned_to = auth.uid());

create policy "Assigned users can update their command center actions"
  on command_center_actions for update
  to authenticated
  using (assigned_to = auth.uid())
  with check (assigned_to = auth.uid());
