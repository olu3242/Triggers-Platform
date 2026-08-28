/*
  # QA + Hardening + Demo Readiness Pack

  ## Purpose
    Testing, stabilization, and presentation-readiness infrastructure
    Enables repeatable QA runs, hardening findings, and demo preparation
    
  ## New Tables
    1. `qa_test_runs` - QA test run sessions
    2. `qa_test_cases` - Predefined test cases catalog
    3. `qa_test_results` - Individual test case results per run
    4. `hardening_findings` - System-wide hardening issues and blockers
  
  ## Test Categories
    - public: Public-facing pages
    - workspace: Role-specific workspaces
    - workflow: Core workflows and processes
    - reporting: Dashboards and reports
    - risk: Risk and accountability systems
  
  ## Test Severities
    - critical: Must pass before launch
    - high: Should pass before demos
    - warning: Nice to have
  
  ## Finding Types
    - qa_failure
    - launch_blocker
    - critical_gap
    - approval_backlog
    - risk_blocker
    - workflow_gap
    - navigation_issue
*/

-- =====================================================
-- QA TEST RUNS
-- =====================================================

create table if not exists qa_test_runs (
  id uuid primary key default gen_random_uuid(),
  run_label text not null,
  run_type text default 'manual',
  status text default 'in_progress',
  summary jsonb default '{}'::jsonb,
  started_at timestamp default now(),
  completed_at timestamp,
  created_by uuid references users(id)
);

-- =====================================================
-- QA TEST CASES
-- =====================================================

create table if not exists qa_test_cases (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  case_key text unique not null,
  case_title text not null,
  role_key text,
  route text,
  expected_result text,
  severity text default 'warning',
  active boolean default true,
  created_at timestamp default now()
);

-- =====================================================
-- QA TEST RESULTS
-- =====================================================

create table if not exists qa_test_results (
  id uuid primary key default gen_random_uuid(),
  qa_test_run_id uuid references qa_test_runs(id) on delete cascade,
  qa_test_case_id uuid references qa_test_cases(id) on delete cascade,
  status text default 'pending',
  actual_result text,
  notes text,
  executed_by uuid references users(id),
  executed_at timestamp default now()
);

-- =====================================================
-- HARDENING FINDINGS
-- =====================================================

create table if not exists hardening_findings (
  id uuid primary key default gen_random_uuid(),
  finding_type text not null,
  category text not null,
  severity text default 'warning',
  title text not null,
  description text,
  linked_route text,
  linked_entity_type text,
  linked_entity_id uuid,
  status text default 'open',
  owner_role text,
  owner_user_id uuid references users(id),
  created_at timestamp default now(),
  resolved_at timestamp
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists qa_test_runs_started_idx on qa_test_runs(started_at desc);
create index if not exists qa_test_cases_category_idx on qa_test_cases(category);
create index if not exists qa_test_cases_active_idx on qa_test_cases(active);
create index if not exists qa_test_results_run_idx on qa_test_results(qa_test_run_id);
create index if not exists qa_test_results_status_idx on qa_test_results(status);
create index if not exists hardening_findings_status_idx on hardening_findings(status);
create index if not exists hardening_findings_severity_idx on hardening_findings(severity);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table qa_test_runs enable row level security;
alter table qa_test_cases enable row level security;
alter table qa_test_results enable row level security;
alter table hardening_findings enable row level security;

create policy "Admins can manage QA test runs"
  on qa_test_runs for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "Admins can view QA test cases"
  on qa_test_cases for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can insert QA test cases"
  on qa_test_cases for insert
  to authenticated
  with check (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage QA test results"
  on qa_test_results for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "Admins can view hardening findings"
  on hardening_findings for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager', 'executive')
    )
  );

create policy "System can create hardening findings"
  on hardening_findings for insert
  to authenticated
  with check (true);

create policy "Admins can update hardening findings"
  on hardening_findings for update
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

-- =====================================================
-- SEED QA TEST CASES
-- =====================================================

insert into qa_test_cases (category, case_key, case_title, role_key, route, expected_result, severity, active)
values
('public', 'home_loads', 'Homepage loads and primary CTA is visible', 'citizen', '/', 'Homepage renders with visible CTA and nav.', 'high', true),
('public', 'active_triggers_load', 'Active triggers page loads with seeded data', 'citizen', '/active-triggers', 'At least one trigger card is visible.', 'high', true),
('workspace', 'citizen_workspace_loads', 'Citizen workspace loads', 'citizen', '/app/workspace/citizen', 'Ideas, supported triggers, or empty states render cleanly.', 'high', true),
('workspace', 'builder_workspace_loads', 'Builder workspace loads', 'builder', '/app/workspace/builder', 'Invites, tasks, or reminders render cleanly.', 'high', true),
('workspace', 'trigger_owner_workspace_loads', 'Trigger owner workspace loads', 'trigger_owner', '/app/workspace/trigger-owner', 'Triggers, approvals, and squad state render cleanly.', 'high', true),
('workspace', 'partner_workspace_loads', 'Partner workspace loads', 'partner_user', '/app/partners/workspace', 'Opportunity inbox or clean empty state renders.', 'high', true),
('workspace', 'governance_workspace_loads', 'Governance workspace loads', 'governance_reviewer', '/app/workspace/governance', 'Review queue or clean empty state renders.', 'warning', true),
('workspace', 'executive_workspace_loads', 'Executive workspace loads', 'executive', '/app/workspace/executive', 'Executive summary widgets render.', 'warning', true),
('workflow', 'approval_queue_loads', 'Approval queue loads with status records', 'admin', '/app/admin/approvals', 'Approval table loads and statuses are visible.', 'high', true),
('workflow', 'routing_dashboard_loads', 'Routing dashboard loads with examples', 'admin', '/app/admin/routing', 'Routing records or clean empty state renders.', 'high', true),
('workflow', 'sponsorship_dashboard_loads', 'Sponsorship dashboard loads', 'admin', '/app/admin/sponsorship-dashboard', 'Sponsor pipeline metrics render.', 'warning', true),
('workflow', 'crm_dashboard_loads', 'CRM dashboard loads', 'admin', '/app/admin/crm', 'Relationship accounts table renders.', 'warning', true),
('workflow', 'revenue_ops_loads', 'Revenue ops page loads', 'admin', '/app/admin/revenue-ops', 'Commercial pipeline metrics render.', 'warning', true),
('reporting', 'executive_dashboard_loads', 'Executive dashboard loads', 'executive', '/app/admin/executive', 'KPIs, health score, and risk panel render.', 'high', true),
('reporting', 'command_center_loads', 'Unified command center loads', 'admin', '/app/admin/command-center', 'Cross-functional metrics and alerts render.', 'critical', true),
('risk', 'gap_analysis_loads', 'Gap analysis page loads', 'admin', '/app/admin/gap-analysis', 'Gap findings and summary render.', 'high', true),
('risk', 'launch_readiness_loads', 'Launch readiness page loads', 'admin', '/app/admin/launch-readiness', 'Readiness summary and checks render.', 'high', true),
('risk', 'reminders_load', 'Reminders page loads', 'admin', '/app/admin/reminders', 'Reminders list renders.', 'warning', true),
('risk', 'escalations_load', 'Escalations page loads', 'admin', '/app/admin/escalations', 'Escalations list renders.', 'warning', true)
on conflict (case_key) do nothing;
