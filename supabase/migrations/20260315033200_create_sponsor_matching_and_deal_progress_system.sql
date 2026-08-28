/*
  # Sponsor Opportunity Matching + Deal Progress System

  ## Purpose
    Enable intelligent sponsor-trigger matching and comprehensive deal progress tracking
    Track sponsor interest, deal stages, milestone completion, and disbursement progress
    
  ## New Tables
    1. `sponsor_match_scores` - Algorithmic sponsor-trigger matching scores
    2. `sponsorship_deal_progress` - Unified deal progress tracking from match to completion
    3. `sponsorship_deal_activity` - Activity log for deal progression events
  
  ## Matching Logic
    Score components:
    - Focus area match: +30 points
    - Geography match: +20 points
    - Readiness fit: +20 points
    - Sponsorship class fit: +20 points
    - Strategic boost: +10 points
  
  ## Deal Progress Stages
    matched → interest_expressed → commitment_created → term_sheet_draft →
    term_sheet_approved → active → milestone_execution → disbursement_in_progress →
    completed → terminated
  
  ## Interest Status Values
    suggested → shared → interested → declined → watchlist → converted
*/

-- =====================================================
-- SPONSOR MATCH SCORES
-- =====================================================

create table if not exists sponsor_match_scores (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  trigger_id uuid,
  base_score integer default 0,
  readiness_score integer default 0,
  geography_score integer default 0,
  final_score integer default 0,
  rationale text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP DEAL PROGRESS
-- =====================================================

create table if not exists sponsorship_deal_progress (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  trigger_id uuid,
  commitment_id uuid references sponsorship_commitments(id) on delete set null,
  term_sheet_id uuid references sponsorship_term_sheets(id) on delete set null,
  progress_stage text default 'matched',
  interest_status text default 'suggested',
  milestone_progress_percent numeric default 0,
  disbursement_progress_percent numeric default 0,
  notes text,
  updated_at timestamp default now(),
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP DEAL ACTIVITY
-- =====================================================

create table if not exists sponsorship_deal_activity (
  id uuid primary key default gen_random_uuid(),
  deal_progress_id uuid references sponsorship_deal_progress(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsor_match_scores_sponsor_idx on sponsor_match_scores(sponsor_id);
create index if not exists sponsor_match_scores_trigger_idx on sponsor_match_scores(trigger_id);
create index if not exists sponsorship_deal_progress_sponsor_idx on sponsorship_deal_progress(sponsor_id);
create index if not exists sponsorship_deal_progress_commitment_idx on sponsorship_deal_progress(commitment_id);
create index if not exists sponsorship_deal_progress_stage_idx on sponsorship_deal_progress(progress_stage);
create index if not exists sponsorship_deal_activity_deal_idx on sponsorship_deal_activity(deal_progress_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsor_match_scores enable row level security;
alter table sponsorship_deal_progress enable row level security;
alter table sponsorship_deal_activity enable row level security;

create policy "Admins can manage sponsor match scores"
  on sponsor_match_scores for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their match scores"
  on sponsor_match_scores for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_match_scores.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage deal progress"
  on sponsorship_deal_progress for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their deal progress"
  on sponsorship_deal_progress for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsorship_deal_progress.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Sponsors can update their interest status"
  on sponsorship_deal_progress for update
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsorship_deal_progress.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsorship_deal_progress.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage deal activity"
  on sponsorship_deal_activity for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their deal activity"
  on sponsorship_deal_activity for select
  to authenticated
  using (
    exists (
      select 1 from sponsorship_deal_progress
      join sponsor_portal_accounts on sponsor_portal_accounts.sponsor_id = sponsorship_deal_progress.sponsor_id
      where sponsorship_deal_progress.id = sponsorship_deal_activity.deal_progress_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );
