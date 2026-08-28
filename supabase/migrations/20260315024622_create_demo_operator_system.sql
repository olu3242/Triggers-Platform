/*
  # Demo Operator System

  ## 1. Demo Scenarios
    - `demo_scenarios` - predefined demo scripts with timing and flows
    - `demo_scenario_steps` - individual steps within each demo scenario
  
  ## 2. Demo Accounts
    - `demo_accounts` - seeded accounts for each role
    - Linked to real users table for authentication
  
  ## 3. Demo Runs
    - `demo_runs` - tracks demo execution sessions
    - `demo_run_steps` - tracks step completion during demos
  
  ## 4. Demo Data Readiness
    - Ensures all required demo data exists
    - Tracks demo data completeness
  
  ## Security
    - RLS enabled on all tables
    - Admin-only access to demo operator features
  
  ## Notes
    - Supports 10-minute, 20-minute, and 30-minute demo formats
    - Provides click paths, talking points, and fallback notes
    - Enables reproducible demo experiences
*/

-- =====================================================
-- DEMO SCENARIOS SYSTEM
-- =====================================================

create table if not exists demo_scenarios (
  id uuid primary key default gen_random_uuid(),
  scenario_key text unique not null,
  title text not null,
  description text,
  duration_minutes integer default 10,
  demo_type text default 'medium',
  roles_covered text[] default '{}',
  talking_points jsonb default '[]'::jsonb,
  success_criteria jsonb default '[]'::jsonb,
  is_active boolean default true,
  sort_order integer default 1,
  created_at timestamp default now()
);

create table if not exists demo_scenario_steps (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid references demo_scenarios(id) on delete cascade,
  step_number integer not null,
  step_type text not null,
  role_context text,
  page_route text,
  action_description text not null,
  expected_outcome text,
  talking_point text,
  fallback_note text,
  is_critical boolean default false,
  created_at timestamp default now()
);

-- =====================================================
-- DEMO ACCOUNTS SYSTEM
-- =====================================================

create table if not exists demo_accounts (
  id uuid primary key default gen_random_uuid(),
  account_key text unique not null,
  role_key text not null,
  email text not null,
  display_name text not null,
  user_id uuid references users(id),
  is_seeded boolean default false,
  seed_data jsonb default '{}'::jsonb,
  created_at timestamp default now()
);

-- =====================================================
-- DEMO RUNS SYSTEM
-- =====================================================

create table if not exists demo_runs (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid references demo_scenarios(id),
  run_type text default 'practice',
  status text default 'in_progress',
  started_by uuid references users(id),
  started_at timestamp default now(),
  completed_at timestamp,
  notes text,
  outcome_summary jsonb default '{}'::jsonb
);

create table if not exists demo_run_steps (
  id uuid primary key default gen_random_uuid(),
  demo_run_id uuid references demo_runs(id) on delete cascade,
  step_id uuid references demo_scenario_steps(id),
  step_number integer not null,
  status text default 'pending',
  completed_at timestamp,
  notes text,
  created_at timestamp default now()
);

create index if not exists demo_scenario_steps_scenario_idx on demo_scenario_steps(scenario_id);
create index if not exists demo_run_steps_run_idx on demo_run_steps(demo_run_id);
create index if not exists demo_accounts_role_idx on demo_accounts(role_key);

-- =====================================================
-- SEED DEMO SCENARIOS
-- =====================================================

insert into demo_scenarios (scenario_key, title, description, duration_minutes, demo_type, roles_covered, talking_points)
values
(
  'quick_platform_demo',
  'Quick Platform Demo',
  'A rapid 10-minute overview showing citizen participation, trigger execution, admin control, and executive visibility.',
  10,
  'short',
  ARRAY['citizen', 'trigger_owner', 'admin', 'executive'],
  '[
    "TRIGGERS helps ideas become structured, accountable, executable initiatives",
    "Citizens submit and support ideas through transparent voting",
    "Trigger owners manage execution with automated squad formation",
    "Admins maintain quality through approval workflows",
    "Executives get command center visibility"
  ]'::jsonb
),
(
  'full_stakeholder_demo',
  'Full Stakeholder Demo',
  'A comprehensive 25-minute demo covering all roles: citizen, builder, trigger owner, partner, admin, and executive.',
  25,
  'full',
  ARRAY['citizen', 'builder', 'trigger_owner', 'partner_user', 'admin', 'executive'],
  '[
    "TRIGGERS connects public participation to structured execution",
    "Every role has clear accountability and transparency",
    "Automation handles routine work while humans make key decisions",
    "Partners get curated opportunities, not random outreach",
    "Leadership sees portfolio health, risk, and forecast in real-time"
  ]'::jsonb
),
(
  'executive_command_demo',
  'Executive Command Demo',
  'A focused 12-minute demo for leadership showing portfolio health, risk monitoring, reporting, and decision tracking.',
  12,
  'executive',
  ARRAY['executive', 'admin'],
  '[
    "Leadership gets a command center, not fragmented dashboards",
    "Real-time portfolio health across all active triggers",
    "Risk alerts surface blockers before they become crises",
    "Reports and meeting packs generate with one click",
    "Decisions and actions are tracked to completion"
  ]'::jsonb
)
on conflict (scenario_key) do nothing;

-- =====================================================
-- SEED DEMO SCENARIO STEPS
-- =====================================================

-- Quick Platform Demo steps
do $$
declare
  quick_demo_id uuid;
begin
  select id into quick_demo_id from demo_scenarios where scenario_key = 'quick_platform_demo';
  
  insert into demo_scenario_steps (scenario_id, step_number, step_type, role_context, page_route, action_description, expected_outcome, talking_point, is_critical)
  values
  (quick_demo_id, 1, 'navigation', 'citizen', '/', 'Open homepage', 'Homepage loads with manifesto and active triggers', 'This is where citizens discover the movement', true),
  (quick_demo_id, 2, 'action', 'citizen', '/workspace/citizen', 'Show citizen workspace', 'Display user ideas, supported triggers, and engagement stats', 'Citizens track their participation and impact', true),
  (quick_demo_id, 3, 'navigation', 'trigger_owner', '/workspace/trigger-owner', 'Open trigger owner workspace', 'Show active triggers and squad status', 'Trigger owners manage structured execution', true),
  (quick_demo_id, 4, 'action', 'trigger_owner', '/workspace/trigger-owner', 'Show squad formation and milestones', 'Display automated squad matching and milestone tracking', 'Automation handles routine work', false),
  (quick_demo_id, 5, 'navigation', 'admin', '/admin', 'Open admin dashboard', 'Show approvals queue and routing', 'Admins maintain quality and trust', true),
  (quick_demo_id, 6, 'action', 'admin', '/admin/approvals', 'Show approval workflow', 'Display pending approvals with validation checks', 'Human-in-the-loop quality control', true),
  (quick_demo_id, 7, 'navigation', 'executive', '/workspace/executive', 'Open executive workspace', 'Show portfolio health and KPIs', 'Leadership command center', true),
  (quick_demo_id, 8, 'action', 'executive', '/workspace/executive', 'Show risk alerts and reports', 'Display critical risks and generated reports', 'Real-time visibility into portfolio health', true);
end $$;

-- Full Stakeholder Demo steps
do $$
declare
  full_demo_id uuid;
begin
  select id into full_demo_id from demo_scenarios where scenario_key = 'full_stakeholder_demo';
  
  insert into demo_scenario_steps (scenario_id, step_number, step_type, role_context, page_route, action_description, expected_outcome, talking_point, is_critical)
  values
  (full_demo_id, 1, 'navigation', 'citizen', '/', 'Open homepage and submit idea', 'Idea submission form appears', 'Citizens surface problems they care about', true),
  (full_demo_id, 2, 'action', 'citizen', '/active-triggers', 'Show active triggers and voting', 'Display triggers with upward/backward voting', 'Transparent momentum tracking', true),
  (full_demo_id, 3, 'navigation', 'builder', '/workspace/builder', 'Open builder workspace', 'Show squad invites and tasks', 'Builders join execution teams', true),
  (full_demo_id, 4, 'action', 'builder', '/workspace/builder', 'Accept invite and view tasks', 'Display onboarding and first tasks', 'Structured onboarding to execution', false),
  (full_demo_id, 5, 'navigation', 'trigger_owner', '/workspace/trigger-owner', 'Show trigger management', 'Display triggers, squad criteria, and approvals', 'End-to-end trigger lifecycle management', true),
  (full_demo_id, 6, 'action', 'trigger_owner', '/workspace/trigger-owner', 'Demonstrate squad formation', 'Show candidate matching and invite sending', 'Automated squad assembly', true),
  (full_demo_id, 7, 'navigation', 'partner_user', '/workspace/partner', 'Open partner workspace', 'Show opportunity inbox', 'Partners see curated opportunities', true),
  (full_demo_id, 8, 'action', 'partner_user', '/workspace/partner', 'Respond to opportunity', 'Partner responds interested/declined', 'Structured partner engagement', false),
  (full_demo_id, 9, 'navigation', 'admin', '/admin', 'Show admin control center', 'Display approvals, routing, reminders, escalations', 'Centralized operational control', true),
  (full_demo_id, 10, 'action', 'admin', '/admin/approvals', 'Process approval request', 'Approve funding readiness or stage transition', 'Quality gates in action', true),
  (full_demo_id, 11, 'action', 'admin', '/admin/gap-analysis', 'Show GAP analysis', 'Display platform health findings', 'Self-auditing platform', false),
  (full_demo_id, 12, 'navigation', 'executive', '/workspace/executive', 'Show executive dashboard', 'Display portfolio health, risks, forecast', 'Leadership visibility', true),
  (full_demo_id, 13, 'action', 'executive', '/workspace/executive', 'Generate report', 'Create executive summary or board pack', 'One-click reporting', true);
end $$;

-- Executive Command Demo steps
do $$
declare
  exec_demo_id uuid;
begin
  select id into exec_demo_id from demo_scenarios where scenario_key = 'executive_command_demo';
  
  insert into demo_scenario_steps (scenario_id, step_number, step_type, role_context, page_route, action_description, expected_outcome, talking_point, is_critical)
  values
  (exec_demo_id, 1, 'navigation', 'executive', '/workspace/executive', 'Open executive workspace', 'Show KPI overview and health score', 'Command center for leadership', true),
  (exec_demo_id, 2, 'action', 'executive', '/workspace/executive', 'Review portfolio health', 'Display health by category and stage', 'Real-time portfolio visibility', true),
  (exec_demo_id, 3, 'action', 'executive', '/workspace/executive', 'Check risk alerts', 'Show critical and high-priority risks', 'Proactive risk monitoring', true),
  (exec_demo_id, 4, 'action', 'executive', '/workspace/executive', 'Review forecast', 'Display projected funding and impact', 'Forward-looking insights', false),
  (exec_demo_id, 5, 'navigation', 'admin', '/admin/reports', 'Open reports section', 'Show available reports', 'Report generation hub', false),
  (exec_demo_id, 6, 'action', 'admin', '/admin/reports', 'Generate executive summary', 'Create narrative briefing', 'Automated reporting', true),
  (exec_demo_id, 7, 'action', 'admin', '/admin/meetings', 'Generate meeting pack', 'Create agenda and briefing', 'Meeting preparation automation', false),
  (exec_demo_id, 8, 'action', 'admin', '/admin/decisions', 'Show decision tracking', 'Display decisions and linked actions', 'Accountability to completion', true);
end $$;

-- =====================================================
-- SEED DEMO ACCOUNTS
-- =====================================================

insert into demo_accounts (account_key, role_key, email, display_name, seed_data)
values
('demo_citizen', 'citizen', 'demo.citizen@triggers.demo', 'Demo Citizen', '{"ideas_count": 2, "triggers_supported": 3}'::jsonb),
('demo_builder', 'builder', 'demo.builder@triggers.demo', 'Demo Builder', '{"squads_joined": 1, "tasks_completed": 5}'::jsonb),
('demo_trigger_owner', 'trigger_owner', 'demo.trigger.owner@triggers.demo', 'Demo Trigger Owner', '{"triggers_owned": 2, "squad_members": 4}'::jsonb),
('demo_partner', 'partner_user', 'demo.partner@triggers.demo', 'Demo Partner User', '{"opportunities_received": 3, "conversions": 1}'::jsonb),
('demo_admin', 'admin', 'demo.admin@triggers.demo', 'Demo Admin', '{"approvals_processed": 12, "routing_dispatched": 5}'::jsonb),
('demo_executive', 'executive', 'demo.executive@triggers.demo', 'Demo Executive', '{"reports_generated": 3, "decisions_made": 8}'::jsonb)
on conflict (account_key) do nothing;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table demo_scenarios enable row level security;
alter table demo_scenario_steps enable row level security;
alter table demo_accounts enable row level security;
alter table demo_runs enable row level security;
alter table demo_run_steps enable row level security;

-- Demo scenarios policies
create policy "Anyone can view active demo scenarios"
  on demo_scenarios for select
  to authenticated
  using (is_active = true);

create policy "Admins can manage demo scenarios"
  on demo_scenarios for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Demo scenario steps policies
create policy "Anyone can view demo steps"
  on demo_scenario_steps for select
  to authenticated
  using (true);

create policy "Admins can manage demo steps"
  on demo_scenario_steps for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Demo accounts policies
create policy "Admins can view demo accounts"
  on demo_accounts for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

-- Demo runs policies
create policy "Users can view their demo runs"
  on demo_runs for select
  to authenticated
  using (started_by = auth.uid());

create policy "Admins can view all demo runs"
  on demo_runs for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Anyone can create demo runs"
  on demo_runs for insert
  to authenticated
  with check (true);

-- Demo run steps policies
create policy "Users can view their demo run steps"
  on demo_run_steps for select
  to authenticated
  using (
    exists (
      select 1 from demo_runs
      where demo_runs.id = demo_run_steps.demo_run_id
      and demo_runs.started_by = auth.uid()
    )
  );

create policy "Users can update their demo run steps"
  on demo_run_steps for all
  to authenticated
  using (
    exists (
      select 1 from demo_runs
      where demo_runs.id = demo_run_steps.demo_run_id
      and demo_runs.started_by = auth.uid()
    )
  );
