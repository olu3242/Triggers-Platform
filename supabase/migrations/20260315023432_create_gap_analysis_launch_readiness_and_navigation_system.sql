/*
  # GAP Analysis, Launch Readiness, and Navigation/Access Control System

  ## 1. GAP Analysis System
    - `gap_findings` - stores identified gaps across product, workflow, data, operations, governance
    - `gap_analysis_runs` - tracks GAP agent execution history
    - `gap_resolution_activity` - logs gap resolution lifecycle
  
  ## 2. Launch Readiness System
    - `launch_readiness_checks` - checklist items for launch preparation
    - `launch_readiness_runs` - execution history of launch sweeps
  
  ## 3. Navigation & Access Control System
    - `navigation_items` - central registry of all navigation items
    - `role_navigation_access` - defines which roles can view which nav items
    - `page_access_rules` - granular page-level permissions by role
  
  ## Security
    - RLS enabled on all tables
    - Policies restrict access based on user roles
  
  ## Notes
    - Supports automated platform health monitoring
    - Launch readiness tracking and validation
    - Role-based navigation and access control
*/

-- =====================================================
-- GAP ANALYSIS SYSTEM
-- =====================================================

create table if not exists gap_findings (
  id uuid primary key default gen_random_uuid(),
  gap_type text not null,
  category text not null,
  entity_type text,
  entity_id uuid,
  severity text default 'warning',
  title text not null,
  message text,
  recommendation text,
  status text default 'open',
  owner_role text,
  owner_user_id uuid references users(id),
  detected_by text default 'gap-agent',
  created_at timestamp default now(),
  resolved_at timestamp
);

create table if not exists gap_analysis_runs (
  id uuid primary key default gen_random_uuid(),
  run_type text default 'full_scan',
  status text default 'success',
  findings_count integer default 0,
  summary jsonb default '{}'::jsonb,
  started_at timestamp default now(),
  completed_at timestamp,
  triggered_by uuid references users(id)
);

create table if not exists gap_resolution_activity (
  id uuid primary key default gen_random_uuid(),
  gap_finding_id uuid references gap_findings(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

create index if not exists gap_findings_status_idx on gap_findings(status);
create index if not exists gap_findings_category_idx on gap_findings(category);
create index if not exists gap_findings_entity_idx on gap_findings(entity_type, entity_id);

-- =====================================================
-- LAUNCH READINESS SYSTEM
-- =====================================================

create table if not exists launch_readiness_checks (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  check_key text not null,
  check_label text not null,
  status text default 'pending',
  severity text default 'warning',
  notes text,
  owner_role text,
  owner_user_id uuid references users(id),
  created_at timestamp default now(),
  completed_at timestamp
);

create table if not exists launch_readiness_runs (
  id uuid primary key default gen_random_uuid(),
  run_type text default 'full_launch_sweep',
  status text default 'success',
  summary jsonb default '{}'::jsonb,
  checks_total integer default 0,
  checks_passed integer default 0,
  checks_warning integer default 0,
  checks_failed integer default 0,
  started_at timestamp default now(),
  completed_at timestamp,
  triggered_by uuid references users(id)
);

create index if not exists launch_readiness_checks_category_idx on launch_readiness_checks(category);
create index if not exists launch_readiness_checks_status_idx on launch_readiness_checks(status);

-- =====================================================
-- NAVIGATION & ACCESS CONTROL SYSTEM
-- =====================================================

create table if not exists navigation_items (
  id uuid primary key default gen_random_uuid(),
  nav_key text unique not null,
  label text not null,
  route text not null,
  nav_group text not null,
  icon_key text,
  sort_order integer default 1,
  is_active boolean default true,
  created_at timestamp default now()
);

create table if not exists role_navigation_access (
  id uuid primary key default gen_random_uuid(),
  role_key text not null,
  nav_key text not null,
  can_view boolean default true,
  created_at timestamp default now()
);

create table if not exists page_access_rules (
  id uuid primary key default gen_random_uuid(),
  route_pattern text not null,
  role_key text not null,
  can_view boolean default true,
  can_create boolean default false,
  can_edit boolean default false,
  can_delete boolean default false,
  created_at timestamp default now()
);

create index if not exists role_navigation_access_role_idx on role_navigation_access(role_key);
create index if not exists page_access_rules_role_idx on page_access_rules(role_key);

-- =====================================================
-- SEED GAP AGENT TO REGISTRY
-- =====================================================

insert into agent_registry (agent_key, agent_name, agent_type, description, scope, status, config)
values (
  'gap-agent',
  'GAP Analysis Agent',
  'governance',
  'Scans the platform for missing workflows, missing data, launch blockers, and operational gaps.',
  'product, workflow, operations, governance, launch_readiness',
  'active',
  '{
    "scan_product_gaps": true,
    "scan_workflow_gaps": true,
    "scan_data_gaps": true,
    "scan_launch_gaps": true,
    "criticality_threshold": "high"
  }'::jsonb
)
on conflict (agent_key) do nothing;

-- =====================================================
-- SEED LAUNCH READINESS CHECKS
-- =====================================================

insert into launch_readiness_checks (category, check_key, check_label, status, severity, owner_role)
values
('navigation', 'public_nav_complete', 'Public navigation routes are complete and clickable', 'pending', 'high', 'ops_manager'),
('navigation', 'admin_nav_complete', 'Admin navigation routes are complete and clickable', 'pending', 'high', 'admin'),
('workspace', 'citizen_workspace_ready', 'Citizen workspace is usable end to end', 'pending', 'high', 'ops_manager'),
('workspace', 'builder_workspace_ready', 'Builder workspace is usable end to end', 'pending', 'high', 'ops_manager'),
('workspace', 'trigger_owner_workspace_ready', 'Trigger owner workspace is usable end to end', 'pending', 'high', 'ops_manager'),
('workspace', 'partner_workspace_ready', 'Partner workspace is usable end to end', 'pending', 'high', 'ops_manager'),
('workspace', 'governance_workspace_ready', 'Governance workspace is usable end to end', 'pending', 'warning', 'governance_reviewer'),
('workspace', 'executive_workspace_ready', 'Executive workspace is usable end to end', 'pending', 'warning', 'executive'),
('demo_data', 'seed_ideas_present', 'Demo ideas are seeded', 'pending', 'high', 'admin'),
('demo_data', 'seed_triggers_present', 'Demo triggers are seeded', 'pending', 'high', 'admin'),
('demo_data', 'seed_partners_present', 'Demo partners are seeded', 'pending', 'high', 'admin'),
('demo_data', 'seed_reports_present', 'Sample reports and briefings are seeded', 'pending', 'warning', 'admin'),
('public_trust', 'manifesto_ready', 'Manifesto page is complete', 'pending', 'warning', 'admin'),
('public_trust', 'legal_pages_ready', 'Terms, privacy, and compliance pages are complete', 'pending', 'critical', 'admin'),
('commercial', 'pricing_ready', 'Pricing page is complete and coherent', 'pending', 'high', 'admin'),
('operations', 'approvals_working', 'Approval queue works end to end', 'pending', 'high', 'admin'),
('operations', 'routing_working', 'Routing flow works end to end', 'pending', 'high', 'ops_manager'),
('operations', 'reports_working', 'Reports and meeting packs generate successfully', 'pending', 'warning', 'executive'),
('qa', 'trigger_journey_tested', 'Idea to trigger journey tested', 'pending', 'critical', 'ops_manager'),
('qa', 'partner_journey_tested', 'Partner onboarding to opportunity response journey tested', 'pending', 'critical', 'ops_manager')
on conflict do nothing;

-- =====================================================
-- SEED NAVIGATION ITEMS
-- =====================================================

insert into navigation_items (nav_key, label, route, nav_group, icon_key, sort_order, is_active)
values
('home', 'Home', '/', 'public', 'home', 1, true),
('movement', 'Movement', '/movement', 'public', 'activity', 2, true),
('active_triggers', 'Active Triggers', '/active-triggers', 'public', 'zap', 3, true),
('community', 'Community', '/community', 'public', 'users', 4, true),
('pricing', 'Pricing', '/pricing', 'public', 'credit-card', 5, true),

('citizen_workspace', 'My Workspace', '/workspace/citizen', 'workspace', 'layout-dashboard', 10, true),
('builder_workspace', 'Builder Workspace', '/workspace/builder', 'workspace', 'wrench', 11, true),
('trigger_owner_workspace', 'Trigger Owner', '/workspace/trigger-owner', 'workspace', 'flag', 12, true),
('partner_workspace', 'Partner Workspace', '/workspace/partner', 'workspace', 'briefcase', 13, true),
('governance_workspace', 'Governance', '/workspace/governance', 'workspace', 'shield', 14, true),
('executive_workspace', 'Executive', '/workspace/executive', 'workspace', 'bar-chart-3', 15, true),

('admin_dashboard', 'Admin Dashboard', '/admin', 'admin', 'settings', 20, true)
on conflict (nav_key) do nothing;

-- =====================================================
-- SEED ROLE NAVIGATION ACCESS
-- =====================================================

insert into role_navigation_access (role_key, nav_key, can_view)
values
('citizen', 'citizen_workspace', true),
('builder', 'builder_workspace', true),
('trigger_owner', 'trigger_owner_workspace', true),
('partner_user', 'partner_workspace', true),
('governance_reviewer', 'governance_workspace', true),
('executive', 'executive_workspace', true),
('admin', 'admin_dashboard', true),
('ops_manager', 'admin_dashboard', true),
('super_admin', 'admin_dashboard', true)
on conflict do nothing;

-- =====================================================
-- SEED PAGE ACCESS RULES
-- =====================================================

insert into page_access_rules (route_pattern, role_key, can_view, can_create, can_edit, can_delete)
values
('/workspace/citizen', 'citizen', true, false, false, false),
('/workspace/builder', 'builder', true, true, true, false),
('/workspace/trigger-owner', 'trigger_owner', true, true, true, false),
('/workspace/partner', 'partner_user', true, true, true, false),
('/workspace/governance', 'governance_reviewer', true, true, true, false),
('/workspace/executive', 'executive', true, false, false, false),
('/admin', 'admin', true, true, true, false),
('/admin', 'ops_manager', true, true, true, false),
('/admin', 'super_admin', true, true, true, true)
on conflict do nothing;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table gap_findings enable row level security;
alter table gap_analysis_runs enable row level security;
alter table gap_resolution_activity enable row level security;
alter table launch_readiness_checks enable row level security;
alter table launch_readiness_runs enable row level security;
alter table navigation_items enable row level security;
alter table role_navigation_access enable row level security;
alter table page_access_rules enable row level security;

-- GAP findings policies
create policy "Admins can view all gap findings"
  on gap_findings for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can manage gap findings"
  on gap_findings for all
  to authenticated
  using (true);

-- Launch readiness policies
create policy "Admins can view launch readiness"
  on launch_readiness_checks for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can manage launch checks"
  on launch_readiness_checks for all
  to authenticated
  using (true);

-- Navigation policies
create policy "Anyone can view navigation items"
  on navigation_items for select
  to authenticated
  using (true);

create policy "Admins can manage navigation"
  on navigation_items for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Anyone can view role navigation access"
  on role_navigation_access for select
  to authenticated
  using (true);

create policy "Anyone can view page access rules"
  on page_access_rules for select
  to authenticated
  using (true);

-- Activity tables
create policy "System can insert gap activity"
  on gap_resolution_activity for insert
  to authenticated
  with check (true);

create policy "Admins can view gap activity"
  on gap_resolution_activity for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

-- Runs tables
create policy "System can insert gap runs"
  on gap_analysis_runs for insert
  to authenticated
  with check (true);

create policy "Admins can view gap runs"
  on gap_analysis_runs for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can insert launch runs"
  on launch_readiness_runs for insert
  to authenticated
  with check (true);

create policy "Admins can view launch runs"
  on launch_readiness_runs for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );
