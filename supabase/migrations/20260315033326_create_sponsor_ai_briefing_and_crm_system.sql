/*
  # Sponsor AI Briefing + Unified Relationship CRM System

  ## Purpose
    AI-powered sponsor briefings, renewal proposals, and unified CRM layer
    Automates relationship intelligence across sponsors, partners, and strategic allies
    
  ## New Tables - AI Briefing System
    1. `sponsor_ai_briefings` - AI-generated sponsor performance briefings
    2. `sponsor_renewal_proposals` - AI-generated renewal/expansion proposals
  
  ## New Tables - Unified CRM Layer
    3. `relationship_accounts` - Unified accounts across sponsors/partners/funders
    4. `relationship_contacts` - Contact details for relationship accounts
    5. `relationship_interactions` - Interaction logs (calls, meetings, emails)
    6. `relationship_opportunities` - Linked opportunities across all account types
    7. `relationship_notes` - Relationship notes and observations
    8. `relationship_health_scores` - Calculated relationship health metrics
  
  ## Briefing Types
    - performance_brief: Current status and metrics
    - renewal_brief: Renewal readiness analysis
    - expansion_brief: Expansion opportunity analysis
    - reactivation_brief: Dormant sponsor reactivation strategy
  
  ## Proposal Types
    - renewal: Contract renewal proposals
    - expansion: Upsell and expansion opportunities
    - reactivation: Re-engagement proposals
  
  ## Account Types
    - sponsor: Funding and support sponsors
    - partner: Strategic and routing partners
    - funder: Grant and institutional funders
    - strategic_ally: Strategic collaborators
    - government: Government and institutional stakeholders
    - venture_build: Deep venture-build collaborators
  
  ## Interaction Types
    - email, call, meeting, proposal_sent, term_sheet_review
    - follow_up, check_in
*/

-- =====================================================
-- SPONSOR AI BRIEFINGS
-- =====================================================

create table if not exists sponsor_ai_briefings (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  briefing_type text not null,
  title text not null,
  summary text,
  key_highlights jsonb default '[]'::jsonb,
  risks jsonb default '[]'::jsonb,
  recommendations jsonb default '[]'::jsonb,
  source_snapshot jsonb default '{}'::jsonb,
  status text default 'generated',
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR RENEWAL PROPOSALS
-- =====================================================

create table if not exists sponsor_renewal_proposals (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  proposal_type text not null,
  title text not null,
  recommended_value numeric default 0,
  currency text default 'USD',
  proposal_summary text,
  rationale jsonb default '[]'::jsonb,
  next_steps jsonb default '[]'::jsonb,
  status text default 'draft',
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP ACCOUNTS (Unified CRM)
-- =====================================================

create table if not exists relationship_accounts (
  id uuid primary key default gen_random_uuid(),
  account_type text not null,
  source_record_type text,
  source_record_id uuid,
  account_name text not null,
  website text,
  country text,
  region text,
  status text default 'active',
  owner_user_id uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP CONTACTS
-- =====================================================

create table if not exists relationship_contacts (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  full_name text not null,
  email text,
  title text,
  phone text,
  is_primary boolean default false,
  created_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP INTERACTIONS
-- =====================================================

create table if not exists relationship_interactions (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  interaction_type text not null,
  interaction_date timestamp default now(),
  summary text,
  next_step text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP OPPORTUNITIES
-- =====================================================

create table if not exists relationship_opportunities (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  opportunity_type text not null,
  linked_trigger_id uuid,
  linked_commitment_id uuid references sponsorship_commitments(id) on delete set null,
  linked_deal_progress_id uuid references sponsorship_deal_progress(id) on delete set null,
  stage text default 'open',
  estimated_value numeric default 0,
  currency text default 'USD',
  notes text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP NOTES
-- =====================================================

create table if not exists relationship_notes (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  note_type text default 'general',
  note_text text not null,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- RELATIONSHIP HEALTH SCORES
-- =====================================================

create table if not exists relationship_health_scores (
  id uuid primary key default gen_random_uuid(),
  relationship_account_id uuid references relationship_accounts(id) on delete cascade,
  health_score numeric default 0,
  engagement_score numeric default 0,
  opportunity_score numeric default 0,
  risk_score numeric default 0,
  summary jsonb default '{}'::jsonb,
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsor_ai_briefings_sponsor_idx on sponsor_ai_briefings(sponsor_id);
create index if not exists sponsor_renewal_proposals_sponsor_idx on sponsor_renewal_proposals(sponsor_id);
create index if not exists relationship_accounts_type_idx on relationship_accounts(account_type);
create index if not exists relationship_accounts_source_idx on relationship_accounts(source_record_type, source_record_id);
create index if not exists relationship_contacts_account_idx on relationship_contacts(relationship_account_id);
create index if not exists relationship_interactions_account_idx on relationship_interactions(relationship_account_id);
create index if not exists relationship_opportunities_account_idx on relationship_opportunities(relationship_account_id);
create index if not exists relationship_notes_account_idx on relationship_notes(relationship_account_id);
create index if not exists relationship_health_scores_account_idx on relationship_health_scores(relationship_account_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsor_ai_briefings enable row level security;
alter table sponsor_renewal_proposals enable row level security;
alter table relationship_accounts enable row level security;
alter table relationship_contacts enable row level security;
alter table relationship_interactions enable row level security;
alter table relationship_opportunities enable row level security;
alter table relationship_notes enable row level security;
alter table relationship_health_scores enable row level security;

create policy "Admins can manage AI briefings"
  on sponsor_ai_briefings for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage renewal proposals"
  on sponsor_renewal_proposals for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship accounts"
  on relationship_accounts for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship contacts"
  on relationship_contacts for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship interactions"
  on relationship_interactions for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship opportunities"
  on relationship_opportunities for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship notes"
  on relationship_notes for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage relationship health scores"
  on relationship_health_scores for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );
