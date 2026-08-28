/*
  # Sponsor Reporting + ROI + Growth System

  ## Purpose
    Comprehensive sponsor reporting, ROI tracking, and growth opportunity identification
    Enables data-driven sponsor relationship management and renewal/expansion workflows
    
  ## New Tables
    1. `sponsor_reporting_snapshots` - Point-in-time sponsor performance snapshots
    2. `sponsor_impact_metrics` - Custom impact and value metrics per sponsor
    3. `sponsor_reports` - Generated sponsor reports and summaries
    4. `sponsor_report_sections` - Structured sections within sponsor reports
    5. `sponsor_growth_signals` - Algorithmic renewal/expansion/dormancy signals
    6. `sponsor_growth_opportunities` - Identified growth opportunities
    7. `sponsor_growth_activity` - Activity log for growth opportunities
  
  ## ROI Score Calculation
    Platform-style ROI based on:
    - Advanced triggers weight (up to 30 points)
    - Funded milestones ratio (up to 25 points)
    - Active deal progression (up to 20 points)
    - Pipeline value influenced (up to 25 points)
    Total: 0-100 scale
  
  ## Growth Signals
    - renewal_readiness: Strong when ROI high + active commitments + recent activity
    - expansion_readiness: Strong when ROI high + multiple deals + pipeline value
    - dormancy_risk: High when no activity + no deals + no reports
    - roi_strength: Direct pull from reporting snapshot
  
  ## Report Types
    - summary: Executive overview
    - milestone_report: Detailed milestone tracking
    - deal_progress: Deal pipeline view
    - roi_report: ROI and value analysis
    - impact_report: Impact metrics focus
    - full_sponsor_pack: Complete sponsor package
*/

-- =====================================================
-- SPONSOR REPORTING SNAPSHOTS
-- =====================================================

create table if not exists sponsor_reporting_snapshots (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  snapshot_period text,
  total_commitment_value numeric default 0,
  total_disbursed_value numeric default 0,
  active_commitments integer default 0,
  funded_milestones integer default 0,
  supported_triggers integer default 0,
  advanced_triggers integer default 0,
  active_deals integer default 0,
  approved_term_sheets integer default 0,
  estimated_pipeline_value numeric default 0,
  roi_score numeric default 0,
  summary jsonb default '{}'::jsonb,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR IMPACT METRICS
-- =====================================================

create table if not exists sponsor_impact_metrics (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  metric_key text not null,
  metric_label text not null,
  metric_value numeric default 0,
  metric_unit text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR REPORTS
-- =====================================================

create table if not exists sponsor_reports (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  report_type text not null,
  title text not null,
  summary jsonb default '{}'::jsonb,
  status text default 'generated',
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR REPORT SECTIONS
-- =====================================================

create table if not exists sponsor_report_sections (
  id uuid primary key default gen_random_uuid(),
  sponsor_report_id uuid references sponsor_reports(id) on delete cascade,
  section_key text not null,
  section_title text not null,
  section_content jsonb default '{}'::jsonb,
  sort_order integer default 1,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR GROWTH SIGNALS
-- =====================================================

create table if not exists sponsor_growth_signals (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  signal_type text not null,
  signal_score numeric default 0,
  signal_label text,
  notes text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR GROWTH OPPORTUNITIES
-- =====================================================

create table if not exists sponsor_growth_opportunities (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  opportunity_type text not null,
  title text not null,
  description text,
  priority text default 'medium',
  status text default 'open',
  recommended_value numeric default 0,
  current_value numeric default 0,
  created_at timestamp default now(),
  updated_at timestamp default now(),
  closed_at timestamp
);

-- =====================================================
-- SPONSOR GROWTH ACTIVITY
-- =====================================================

create table if not exists sponsor_growth_activity (
  id uuid primary key default gen_random_uuid(),
  growth_opportunity_id uuid references sponsor_growth_opportunities(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsor_reporting_snapshots_sponsor_idx on sponsor_reporting_snapshots(sponsor_id);
create index if not exists sponsor_impact_metrics_sponsor_idx on sponsor_impact_metrics(sponsor_id);
create index if not exists sponsor_reports_sponsor_idx on sponsor_reports(sponsor_id);
create index if not exists sponsor_report_sections_report_idx on sponsor_report_sections(sponsor_report_id);
create index if not exists sponsor_growth_signals_sponsor_idx on sponsor_growth_signals(sponsor_id);
create index if not exists sponsor_growth_opportunities_sponsor_idx on sponsor_growth_opportunities(sponsor_id);
create index if not exists sponsor_growth_opportunities_status_idx on sponsor_growth_opportunities(status);
create index if not exists sponsor_growth_activity_opportunity_idx on sponsor_growth_activity(growth_opportunity_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsor_reporting_snapshots enable row level security;
alter table sponsor_impact_metrics enable row level security;
alter table sponsor_reports enable row level security;
alter table sponsor_report_sections enable row level security;
alter table sponsor_growth_signals enable row level security;
alter table sponsor_growth_opportunities enable row level security;
alter table sponsor_growth_activity enable row level security;

create policy "Admins can manage sponsor reporting snapshots"
  on sponsor_reporting_snapshots for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their reporting snapshots"
  on sponsor_reporting_snapshots for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_reporting_snapshots.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage impact metrics"
  on sponsor_impact_metrics for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their impact metrics"
  on sponsor_impact_metrics for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_impact_metrics.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage sponsor reports"
  on sponsor_reports for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their reports"
  on sponsor_reports for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_reports.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage report sections"
  on sponsor_report_sections for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their report sections"
  on sponsor_report_sections for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_reports
      join sponsor_portal_accounts on sponsor_portal_accounts.sponsor_id = sponsor_reports.sponsor_id
      where sponsor_reports.id = sponsor_report_sections.sponsor_report_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage growth signals"
  on sponsor_growth_signals for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage growth opportunities"
  on sponsor_growth_opportunities for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage growth activity"
  on sponsor_growth_activity for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );
