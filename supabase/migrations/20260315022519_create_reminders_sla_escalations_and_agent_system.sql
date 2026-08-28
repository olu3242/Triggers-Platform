/*
  # Reminders, SLA Escalations, and Agent System

  ## 1. Reminders System
    - `reminders` - stores all reminder records for actions, approvals, routing, etc.
    - `reminder_rules` - defines configurable reminder rules by entity type
    - `reminder_activity` - tracks reminder lifecycle events
  
  ## 2. SLA & Escalation System
    - `sla_rules` - defines service level agreements by entity type
    - `escalations` - tracks breached SLAs requiring attention
    - `escalation_activity` - logs escalation lifecycle events
  
  ## 3. Agent System
    - `agent_registry` - central registry of all platform agents
    - `agent_runs` - execution log for agent activities
    - `agent_tasks` - task queue for agent work items
  
  ## Security
    - RLS enabled on all tables
    - Policies restrict access based on user roles and ownership
  
  ## Notes
    - Supports automated follow-up and accountability workflows
    - Event-driven agent architecture for workflow automation
    - Comprehensive tracking and audit trails
*/

-- =====================================================
-- REMINDERS SYSTEM
-- =====================================================

create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  reminder_type text not null,
  entity_type text not null,
  entity_id uuid not null,
  user_id uuid references users(id) on delete cascade,
  title text not null,
  message text,
  due_at timestamp,
  status text default 'pending',
  priority text default 'medium',
  sent_at timestamp,
  created_at timestamp default now()
);

create table if not exists reminder_rules (
  id uuid primary key default gen_random_uuid(),
  rule_key text unique not null,
  entity_type text not null,
  reminder_type text not null,
  days_before integer default 1,
  escalate_after_days integer default 1,
  active boolean default true,
  created_at timestamp default now()
);

create table if not exists reminder_activity (
  id uuid primary key default gen_random_uuid(),
  reminder_id uuid references reminders(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

create index if not exists reminders_status_idx on reminders(status);
create index if not exists reminders_user_idx on reminders(user_id);
create index if not exists reminders_entity_idx on reminders(entity_type, entity_id);

-- =====================================================
-- SLA & ESCALATION SYSTEM
-- =====================================================

create table if not exists sla_rules (
  id uuid primary key default gen_random_uuid(),
  rule_key text unique not null,
  entity_type text not null,
  severity text default 'warning',
  response_hours integer default 24,
  escalation_hours integer default 48,
  escalation_target_role text,
  active boolean default true,
  created_at timestamp default now()
);

create table if not exists escalations (
  id uuid primary key default gen_random_uuid(),
  escalation_type text not null,
  entity_type text not null,
  entity_id uuid not null,
  severity text default 'warning',
  title text not null,
  message text,
  assigned_role text,
  assigned_user_id uuid references users(id),
  status text default 'open',
  created_at timestamp default now(),
  acknowledged_at timestamp,
  resolved_at timestamp
);

create table if not exists escalation_activity (
  id uuid primary key default gen_random_uuid(),
  escalation_id uuid references escalations(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

create index if not exists escalations_status_idx on escalations(status);
create index if not exists escalations_entity_idx on escalations(entity_type, entity_id);

-- =====================================================
-- AGENT SYSTEM
-- =====================================================

create table if not exists agent_registry (
  id uuid primary key default gen_random_uuid(),
  agent_key text unique not null,
  agent_name text not null,
  agent_type text not null,
  description text,
  scope text,
  status text default 'active',
  config jsonb default '{}'::jsonb,
  created_at timestamp default now()
);

create table if not exists agent_runs (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null,
  entity_type text,
  entity_id uuid,
  trigger_event text,
  status text default 'success',
  input_payload jsonb default '{}'::jsonb,
  output_payload jsonb default '{}'::jsonb,
  result_summary text,
  started_at timestamp default now(),
  completed_at timestamp,
  triggered_by uuid references users(id)
);

create table if not exists agent_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null,
  entity_type text,
  entity_id uuid,
  task_type text not null,
  status text default 'pending',
  priority text default 'medium',
  payload jsonb default '{}'::jsonb,
  scheduled_at timestamp default now(),
  started_at timestamp,
  completed_at timestamp,
  created_at timestamp default now()
);

-- =====================================================
-- SEED DEFAULT REMINDER RULES
-- =====================================================

insert into reminder_rules (rule_key, entity_type, reminder_type, days_before, escalate_after_days, active)
values
('action_due_default', 'action_item', 'action_due', 2, 2, true),
('approval_due_default', 'approval_request', 'approval_due', 1, 2, true),
('routing_follow_up_default', 'routing_match', 'routing_follow_up', 1, 2, true),
('squad_task_due_default', 'squad_task', 'squad_task_due', 1, 2, true)
on conflict (rule_key) do nothing;

-- =====================================================
-- SEED DEFAULT SLA RULES
-- =====================================================

insert into sla_rules (
  rule_key,
  entity_type,
  severity,
  response_hours,
  escalation_hours,
  escalation_target_role,
  active
)
values
('approval_request_default', 'approval_request', 'high', 24, 48, 'admin', true),
('action_item_default', 'action_item', 'warning', 24, 72, 'ops_manager', true),
('routing_match_default', 'routing_match', 'high', 24, 48, 'ops_manager', true),
('risk_alert_default', 'portfolio_risk_alert', 'critical', 12, 24, 'super_admin', true),
('governance_review_default', 'governance_review', 'critical', 24, 48, 'governance_reviewer', true),
('partner_response_default', 'partner_response', 'warning', 48, 96, 'ops_manager', true)
on conflict (rule_key) do nothing;

-- =====================================================
-- SEED AGENT REGISTRY
-- =====================================================

insert into agent_registry (agent_key, agent_name, agent_type, description, scope, status)
values
('idea-intake-agent', 'Idea Intake Agent', 'assistant', 'Helps users submit stronger ideas', 'user-facing', 'active'),
('validation-agent', 'Validation Agent', 'workflow', 'Runs structured checks before risky actions', 'internal', 'active'),
('refinement-agent', 'Refinement Agent', 'intelligence', 'Generates Try Again guidance for ideas', 'internal', 'active'),
('squad-match-agent', 'Squad Match Agent', 'intelligence', 'Recommends squad candidates', 'internal', 'active'),
('squad-onboarding-agent', 'Squad Onboarding Agent', 'assistant', 'Welcomes new squad members', 'user-facing', 'active'),
('task-assignment-agent', 'Task Assignment Agent', 'workflow', 'Assigns tasks based on milestones', 'internal', 'active'),
('partner-onboarding-agent', 'Partner Onboarding Agent', 'assistant', 'Guides partner profile completion', 'user-facing', 'active'),
('routing-recommendation-agent', 'Routing Recommendation Agent', 'intelligence', 'Recommends best partner routing path', 'internal', 'active'),
('executive-briefing-agent', 'Executive Briefing Agent', 'reporting', 'Generates executive summaries', 'internal', 'active'),
('reminder-agent', 'Reminder Agent', 'workflow', 'Sends due-soon nudges', 'internal', 'active'),
('escalation-agent', 'Escalation Agent', 'workflow', 'Raises overdue issues to appropriate roles', 'internal', 'active')
on conflict (agent_key) do nothing;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table reminders enable row level security;
alter table reminder_rules enable row level security;
alter table reminder_activity enable row level security;
alter table sla_rules enable row level security;
alter table escalations enable row level security;
alter table escalation_activity enable row level security;
alter table agent_registry enable row level security;
alter table agent_runs enable row level security;
alter table agent_tasks enable row level security;

-- Reminders policies
create policy "Users can view their own reminders"
  on reminders for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins can view all reminders"
  on reminders for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "System can insert reminders"
  on reminders for insert
  to authenticated
  with check (true);

create policy "System can update reminders"
  on reminders for update
  to authenticated
  using (true);

-- Reminder rules policies
create policy "Anyone can view reminder rules"
  on reminder_rules for select
  to authenticated
  using (true);

create policy "Admins can manage reminder rules"
  on reminder_rules for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Escalations policies
create policy "Users can view assigned escalations"
  on escalations for select
  to authenticated
  using (
    auth.uid() = assigned_user_id
    or exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can insert escalations"
  on escalations for insert
  to authenticated
  with check (true);

create policy "Assigned users can update escalations"
  on escalations for update
  to authenticated
  using (
    auth.uid() = assigned_user_id
    or exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- SLA rules policies
create policy "Anyone can view SLA rules"
  on sla_rules for select
  to authenticated
  using (true);

create policy "Admins can manage SLA rules"
  on sla_rules for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Agent registry policies
create policy "Anyone can view agent registry"
  on agent_registry for select
  to authenticated
  using (true);

create policy "Admins can manage agents"
  on agent_registry for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Agent runs policies
create policy "Admins can view all agent runs"
  on agent_runs for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can insert agent runs"
  on agent_runs for insert
  to authenticated
  with check (true);

-- Agent tasks policies
create policy "Admins can view all agent tasks"
  on agent_tasks for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'ops_manager')
    )
  );

create policy "System can manage agent tasks"
  on agent_tasks for all
  to authenticated
  using (true);

-- Activity tables policies
create policy "Users can view relevant reminder activity"
  on reminder_activity for select
  to authenticated
  using (
    exists (
      select 1 from reminders
      where reminders.id = reminder_activity.reminder_id
      and reminders.user_id = auth.uid()
    )
    or exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "System can insert reminder activity"
  on reminder_activity for insert
  to authenticated
  with check (true);

create policy "Users can view relevant escalation activity"
  on escalation_activity for select
  to authenticated
  using (
    exists (
      select 1 from escalations
      where escalations.id = escalation_activity.escalation_id
      and escalations.assigned_user_id = auth.uid()
    )
    or exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "System can insert escalation activity"
  on escalation_activity for insert
  to authenticated
  with check (true);
