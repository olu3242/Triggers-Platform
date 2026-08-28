/*
  # Revenue Ops + Commercial Pipeline Layer

  ## Purpose
    Unified commercial operating system across sponsors, partners, commitments, term sheets,
    renewals, expansion opportunities, relationship health, and forecasted commercial value.
    
  ## New Tables
    1. `commercial_accounts` - Unified commercial accounts layer
    2. `commercial_opportunities` - Pipeline opportunities across all deal types
    3. `commercial_stage_history` - Stage progression tracking
    4. `commercial_forecasts` - Probability-weighted forecast snapshots
    5. `commercial_health_signals` - Deal health and momentum signals
    6. `commercial_actions` - Next actions and task management
  
  ## Commercial Stages
    identified → qualified → proposal → term_sheet → approval → commitment →
    active → won / lost / stalled
  
  ## Stage-Based Probability Model
    - identified: 10%
    - qualified: 25%
    - proposal: 40%
    - term_sheet: 60%
    - approval: 75%
    - commitment: 90%
    - active: 100%
    - won: 100%
    - lost: 0%
    - stalled: 15%
  
  ## Opportunity Types
    - new_sponsorship
    - renewal
    - expansion
    - venture_build
    - pilot
    - strategic_partnership
    - grant
    - enterprise_deal
*/

-- =====================================================
-- COMMERCIAL ACCOUNTS
-- =====================================================

create table if not exists commercial_accounts (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  account_name text not null,
  account_type text not null,
  owner_user_id uuid references users(id),
  status text default 'active',
  created_at timestamp default now()
);

-- =====================================================
-- COMMERCIAL OPPORTUNITIES
-- =====================================================

create table if not exists commercial_opportunities (
  id uuid primary key default gen_random_uuid(),
  commercial_account_id uuid references commercial_accounts(id) on delete cascade,
  opportunity_type text not null,
  linked_trigger_id uuid,
  linked_commitment_id uuid references sponsorship_commitments(id) on delete set null,
  linked_term_sheet_id uuid references sponsorship_term_sheets(id) on delete set null,
  linked_growth_opportunity_id uuid references sponsor_growth_opportunities(id) on delete set null,
  title text not null,
  stage text default 'identified',
  estimated_value numeric default 0,
  currency text default 'USD',
  probability_percent numeric default 0,
  forecast_value numeric default 0,
  expected_close_date timestamp,
  status text default 'open',
  notes text,
  created_at timestamp default now(),
  updated_at timestamp default now(),
  closed_at timestamp
);

-- =====================================================
-- COMMERCIAL STAGE HISTORY
-- =====================================================

create table if not exists commercial_stage_history (
  id uuid primary key default gen_random_uuid(),
  commercial_opportunity_id uuid references commercial_opportunities(id) on delete cascade,
  previous_stage text,
  new_stage text not null,
  notes text,
  changed_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- COMMERCIAL FORECASTS
-- =====================================================

create table if not exists commercial_forecasts (
  id uuid primary key default gen_random_uuid(),
  commercial_opportunity_id uuid references commercial_opportunities(id) on delete cascade,
  probability_percent numeric default 0,
  forecast_value numeric default 0,
  confidence_label text default 'low',
  created_at timestamp default now()
);

-- =====================================================
-- COMMERCIAL HEALTH SIGNALS
-- =====================================================

create table if not exists commercial_health_signals (
  id uuid primary key default gen_random_uuid(),
  commercial_opportunity_id uuid references commercial_opportunities(id) on delete cascade,
  signal_type text not null,
  signal_score numeric default 0,
  signal_label text,
  notes text,
  created_at timestamp default now()
);

-- =====================================================
-- COMMERCIAL ACTIONS
-- =====================================================

create table if not exists commercial_actions (
  id uuid primary key default gen_random_uuid(),
  commercial_opportunity_id uuid references commercial_opportunities(id) on delete cascade,
  action_title text not null,
  assigned_to uuid references users(id),
  due_date timestamp,
  status text default 'open',
  notes text,
  created_at timestamp default now(),
  completed_at timestamp
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists commercial_accounts_relationship_idx on commercial_accounts(relationship_account_id);
create index if not exists commercial_opportunities_account_idx on commercial_opportunities(commercial_account_id);
create index if not exists commercial_opportunities_stage_idx on commercial_opportunities(stage);
create index if not exists commercial_opportunities_status_idx on commercial_opportunities(status);
create index if not exists commercial_stage_history_opportunity_idx on commercial_stage_history(commercial_opportunity_id);
create index if not exists commercial_forecasts_opportunity_idx on commercial_forecasts(commercial_opportunity_id);
create index if not exists commercial_health_signals_opportunity_idx on commercial_health_signals(commercial_opportunity_id);
create index if not exists commercial_actions_opportunity_idx on commercial_actions(commercial_opportunity_id);
create index if not exists commercial_actions_status_idx on commercial_actions(status);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table commercial_accounts enable row level security;
alter table commercial_opportunities enable row level security;
alter table commercial_stage_history enable row level security;
alter table commercial_forecasts enable row level security;
alter table commercial_health_signals enable row level security;
alter table commercial_actions enable row level security;

create policy "Admins can manage commercial accounts"
  on commercial_accounts for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can manage commercial opportunities"
  on commercial_opportunities for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can view commercial stage history"
  on commercial_stage_history for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can insert commercial stage history"
  on commercial_stage_history for insert
  to authenticated
  with check (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can view commercial forecasts"
  on commercial_forecasts for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "System can insert commercial forecasts"
  on commercial_forecasts for insert
  to authenticated
  with check (true);

create policy "Admins can manage commercial health signals"
  on commercial_health_signals for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Admins can manage commercial actions"
  on commercial_actions for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin', 'executive', 'ops_manager')
    )
  );

create policy "Assigned users can view their commercial actions"
  on commercial_actions for select
  to authenticated
  using (assigned_to = auth.uid());

create policy "Assigned users can update their commercial actions"
  on commercial_actions for update
  to authenticated
  using (assigned_to = auth.uid())
  with check (assigned_to = auth.uid());
