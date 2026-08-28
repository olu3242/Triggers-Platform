/*
  # Sponsor Intake + Portal Workflow System

  ## Purpose
    Complete sponsor intake, qualification, and portal access system
    Enables sponsors to submit interest, be qualified by admins, and access portal
    
  ## New Tables
    1. `sponsor_intake_submissions` - Public sponsor intake form submissions
    2. `sponsor_portal_accounts` - Portal access for qualified sponsors
    3. `sponsor_opportunity_links` - Sponsor-trigger opportunity matching
    4. `sponsor_portal_activity` - Activity log for sponsor portal actions
  
  ## Sponsor Classes
    - funding: Cash funding sponsors
    - strategic: Strategic access and pilot support
    - enablement: In-kind resources and tools
    - venture_build: Deep productization partnerships
  
  ## Support Types
    - cash_funding
    - pilot_support
    - advisory_support
    - cloud_credits
    - distribution_access
    - institutional_partnership
*/

-- =====================================================
-- SPONSOR INTAKE SUBMISSIONS
-- =====================================================

create table if not exists sponsor_intake_submissions (
  id uuid primary key default gen_random_uuid(),
  sponsor_name text not null,
  sponsor_class text not null,
  website text,
  contact_name text,
  contact_email text not null,
  country text,
  region text,
  focus_areas text[] default '{}',
  support_types text[] default '{}',
  funding_min numeric default 0,
  funding_max numeric default 0,
  notes text,
  status text default 'submitted',
  created_at timestamp default now(),
  reviewed_at timestamp,
  reviewed_by uuid references users(id)
);

-- =====================================================
-- SPONSOR PORTAL ACCOUNTS
-- =====================================================

create table if not exists sponsor_portal_accounts (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  portal_role text default 'sponsor_admin',
  status text default 'active',
  created_at timestamp default now(),
  unique(sponsor_id, user_id)
);

-- =====================================================
-- SPONSOR OPPORTUNITY LINKS
-- =====================================================

create table if not exists sponsor_opportunity_links (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  trigger_id uuid,
  link_status text default 'suggested',
  rationale text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSOR PORTAL ACTIVITY
-- =====================================================

create table if not exists sponsor_portal_activity (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  action_type text not null,
  notes text,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsor_intake_status_idx on sponsor_intake_submissions(status);
create index if not exists sponsor_opportunity_links_sponsor_idx on sponsor_opportunity_links(sponsor_id);
create index if not exists sponsor_opportunity_links_trigger_idx on sponsor_opportunity_links(trigger_id);
create index if not exists sponsor_portal_activity_sponsor_idx on sponsor_portal_activity(sponsor_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsor_intake_submissions enable row level security;
alter table sponsor_portal_accounts enable row level security;
alter table sponsor_opportunity_links enable row level security;
alter table sponsor_portal_activity enable row level security;

create policy "Anyone can submit sponsor intake"
  on sponsor_intake_submissions for insert
  to anon, authenticated
  with check (true);

create policy "Admins can view all sponsor intake submissions"
  on sponsor_intake_submissions for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can update sponsor intake submissions"
  on sponsor_intake_submissions for update
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their portal account"
  on sponsor_portal_accounts for select
  to authenticated
  using (user_id = auth.uid());

create policy "Admins can manage portal accounts"
  on sponsor_portal_accounts for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their opportunities"
  on sponsor_opportunity_links for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_opportunity_links.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage sponsor opportunities"
  on sponsor_opportunity_links for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Sponsors can view their activity"
  on sponsor_portal_activity for select
  to authenticated
  using (
    exists (
      select 1 from sponsor_portal_accounts
      where sponsor_portal_accounts.sponsor_id = sponsor_portal_activity.sponsor_id
      and sponsor_portal_accounts.user_id = auth.uid()
    )
  );

create policy "Admins can manage sponsor activity"
  on sponsor_portal_activity for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );
