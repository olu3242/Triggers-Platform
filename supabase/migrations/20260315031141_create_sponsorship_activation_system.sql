/*
  # TRIGGERS Sponsorship + Venture Activation System

  ## Purpose
    Complete sponsorship framework for funding, enablement, strategic support, and venture-build partnerships
    Includes term sheets, deal rooms, warranties, conditions, TRIGGERS participation models, and approval workflows
    
  ## New Tables
    1. `sponsors` - Organizations providing capital, access, or enablement
    2. `sponsorship_programs` - Specific programs (funding, strategic, enablement, venture-build)
    3. `sponsorship_commitments` - Individual sponsorship deals tied to innovation_triggers/programs
    4. `sponsorship_milestones` - Milestone-based disbursement tracking
    5. `sponsorship_disbursements` - Payment/resource disbursement records
    6. `sponsorship_terms` - Legal terms (exclusivity, duration, IP, termination)
    7. `sponsorship_participation` - TRIGGERS economic participation (fees, equity, revenue share)
    8. `sponsorship_warranties` - Platform, sponsor, and founder warranties
    9. `sponsorship_conditions` - Lawful use, ethical AI, anti-corruption conditions
    10. `sponsorship_approvals` - Approval workflow for commitments
    11. `sponsorship_deal_rooms` - Deal room summaries and status
  
  ## Default Economic Model
    - Activation Fee: configurable
    - Success Fee: 10% default
    - Optional Venture Build: 3-5% equity OR 7% revenue share until 2x cap
  
  ## Default Legal Posture
    - Non-exclusive by default
    - 6-month default term
    - Milestone-based disbursement
    - Lawful-use restriction
    - Ethical AI / responsible innovation required
    - No outcome guarantee
    - Founder retains pre-existing IP
    - TRIGGERS participation applies where it materially helps
  
  ## Sponsor Classes
    - Funding Sponsor (grants, pilot funding, prizes)
    - Strategic Sponsor (market access, distribution, endorsement)
    - Enablement Sponsor (cloud credits, tools, mentors, compliance)
    - Venture Build Sponsor (capital + execution support)
*/

-- =====================================================
-- SPONSORS
-- =====================================================

create table if not exists sponsors (
  id uuid primary key default gen_random_uuid(),
  sponsor_name text not null,
  sponsor_type text not null,
  contact_name text,
  contact_email text,
  website text,
  country text,
  region text,
  description text,
  status text default 'active',
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP PROGRAMS
-- =====================================================

create table if not exists sponsorship_programs (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references sponsors(id) on delete cascade,
  program_name text not null,
  description text,
  sponsorship_class text not null,
  funding_type text,
  total_commitment numeric default 0,
  currency text default 'USD',
  status text default 'draft',
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP COMMITMENTS
-- =====================================================

create table if not exists sponsorship_commitments (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references sponsorship_programs(id) on delete cascade,
  trigger_id uuid references innovation_triggers(id) on delete set null,
  title text not null,
  commitment_type text not null,
  commitment_value numeric default 0,
  currency text default 'USD',
  status text default 'pending',
  start_date timestamp,
  end_date timestamp,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP MILESTONES
-- =====================================================

create table if not exists sponsorship_milestones (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  milestone_title text not null,
  milestone_description text,
  milestone_value numeric default 0,
  currency text default 'USD',
  due_date timestamp,
  status text default 'open',
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP DISBURSEMENTS
-- =====================================================

create table if not exists sponsorship_disbursements (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  milestone_id uuid references sponsorship_milestones(id) on delete set null,
  disbursement_amount numeric default 0,
  currency text default 'USD',
  disbursement_status text default 'pending',
  disbursed_at timestamp,
  notes text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP TERMS
-- =====================================================

create table if not exists sponsorship_terms (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  term_version text default 'v1',
  exclusivity_scope text default 'non_exclusive',
  term_length_months integer default 6,
  renewal_terms text,
  ip_ownership_model text default 'founder_retains_pre_existing',
  commercialization_terms text,
  termination_terms text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP PARTICIPATION (TRIGGERS ECONOMICS)
-- =====================================================

create table if not exists sponsorship_participation (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  triggers_fee_type text not null default 'hybrid',
  activation_fee numeric default 0,
  success_fee_percent numeric default 10,
  equity_percent numeric default 0,
  revenue_share_percent numeric default 0,
  revenue_share_cap_multiple numeric default 0,
  notes text,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP WARRANTIES
-- =====================================================

create table if not exists sponsorship_warranties (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  warranty_type text not null,
  warranty_text text not null,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP CONDITIONS
-- =====================================================

create table if not exists sponsorship_conditions (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  condition_type text not null,
  condition_text text not null,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP APPROVALS
-- =====================================================

create table if not exists sponsorship_approvals (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  approval_status text default 'pending',
  approved_by uuid references users(id),
  approval_notes text,
  approved_at timestamp,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP DEAL ROOMS
-- =====================================================

create table if not exists sponsorship_deal_rooms (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  room_status text default 'open',
  summary jsonb default '{}'::jsonb,
  created_by uuid references users(id),
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsorship_programs_sponsor_idx on sponsorship_programs(sponsor_id);
create index if not exists sponsorship_commitments_program_idx on sponsorship_commitments(program_id);
create index if not exists sponsorship_commitments_trigger_idx on sponsorship_commitments(trigger_id);
create index if not exists sponsorship_milestones_commitment_idx on sponsorship_milestones(commitment_id);
create index if not exists sponsorship_disbursements_commitment_idx on sponsorship_disbursements(commitment_id);
create index if not exists sponsorship_terms_commitment_idx on sponsorship_terms(commitment_id);
create index if not exists sponsorship_participation_commitment_idx on sponsorship_participation(commitment_id);
create index if not exists sponsorship_approvals_commitment_idx on sponsorship_approvals(commitment_id);

-- =====================================================
-- SEED DEFAULT SPONSORS
-- =====================================================

insert into sponsors (sponsor_name, sponsor_type, country, region, description, status)
values
  ('Global Education Fund', 'funding_sponsor', 'International', 'Global', 'Funding innovation in education and skills development worldwide', 'active'),
  ('Civic Impact Alliance', 'strategic_sponsor', 'United States', 'North America', 'Strategic partner for civic technology and governance innovation', 'active'),
  ('AI Cloud Africa', 'enablement_sponsor', 'South Africa', 'Africa', 'Cloud infrastructure and AI enablement for African innovators', 'active'),
  ('LaunchForge Studio', 'venture_build_sponsor', 'United Kingdom', 'Europe', 'Venture build partner for productization and go-to-market acceleration', 'active')
on conflict do nothing;

-- =====================================================
-- SEED SPONSORSHIP PROGRAMS
-- =====================================================

do $$
declare
  v_sponsor_id uuid;
begin
  select id into v_sponsor_id from sponsors where sponsor_name = 'Global Education Fund' limit 1;
  if v_sponsor_id is not null then
    insert into sponsorship_programs (sponsor_id, program_name, description, sponsorship_class, total_commitment, currency, status)
    values
      (v_sponsor_id, 'Education Innovation Challenge', 'Funding transformative ideas in education technology and skills training', 'funding', 500000, 'USD', 'active')
    on conflict do nothing;
  end if;

  select id into v_sponsor_id from sponsors where sponsor_name = 'Civic Impact Alliance' limit 1;
  if v_sponsor_id is not null then
    insert into sponsorship_programs (sponsor_id, program_name, description, sponsorship_class, total_commitment, currency, status)
    values
      (v_sponsor_id, 'Civic Infrastructure Pilot Fund', 'Strategic support for civic technology pilots and governance innovation', 'strategic', 300000, 'USD', 'active')
    on conflict do nothing;
  end if;

  select id into v_sponsor_id from sponsors where sponsor_name = 'AI Cloud Africa' limit 1;
  if v_sponsor_id is not null then
    insert into sponsorship_programs (sponsor_id, program_name, description, sponsorship_class, total_commitment, currency, status)
    values
      (v_sponsor_id, 'Responsible AI Community Enablement Program', 'Cloud credits, AI tools, and technical mentorship for ethical AI innovation', 'enablement', 200000, 'USD', 'active')
    on conflict do nothing;
  end if;

  select id into v_sponsor_id from sponsors where sponsor_name = 'LaunchForge Studio' limit 1;
  if v_sponsor_id is not null then
    insert into sponsorship_programs (sponsor_id, program_name, description, sponsorship_class, total_commitment, currency, status)
    values
      (v_sponsor_id, 'Youth Skills Venture Build Program', 'Capital plus execution support for youth skills and workforce development solutions', 'venture_build', 1000000, 'USD', 'active')
    on conflict do nothing;
  end if;
end $$;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsors enable row level security;
alter table sponsorship_programs enable row level security;
alter table sponsorship_commitments enable row level security;
alter table sponsorship_milestones enable row level security;
alter table sponsorship_disbursements enable row level security;
alter table sponsorship_terms enable row level security;
alter table sponsorship_participation enable row level security;
alter table sponsorship_warranties enable row level security;
alter table sponsorship_conditions enable row level security;
alter table sponsorship_approvals enable row level security;
alter table sponsorship_deal_rooms enable row level security;

-- Sponsors - public read for active
create policy "Anyone can view active sponsors"
  on sponsors for select
  to authenticated
  using (status = 'active');

create policy "Admins can manage sponsors"
  on sponsors for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Sponsorship programs - public read for active
create policy "Anyone can view active programs"
  on sponsorship_programs for select
  to authenticated
  using (status = 'active');

create policy "Admins can manage programs"
  on sponsorship_programs for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Sponsorship commitments - admins and squad members
create policy "Admins can view all commitments"
  on sponsorship_commitments for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Squad members can view trigger commitments"
  on sponsorship_commitments for select
  to authenticated
  using (
    exists (
      select 1 from squads
      where squads.trigger_id = sponsorship_commitments.trigger_id
      and squads.user_id = auth.uid()
    )
  );

create policy "Admins can manage commitments"
  on sponsorship_commitments for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Sponsorship milestones - inherit from commitments
create policy "Users can view accessible milestones"
  on sponsorship_milestones for select
  to authenticated
  using (
    exists (
      select 1 from sponsorship_commitments sc
      where sc.id = sponsorship_milestones.commitment_id
      and (
        exists (
          select 1 from users
          where users.id = auth.uid()
          and users.role in ('admin', 'super_admin')
        )
        or exists (
          select 1 from squads
          where squads.trigger_id = sc.trigger_id
          and squads.user_id = auth.uid()
        )
      )
    )
  );

create policy "Admins can manage milestones"
  on sponsorship_milestones for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Sponsorship disbursements - admins only
create policy "Admins can manage disbursements"
  on sponsorship_disbursements for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Sponsorship terms, participation, warranties, conditions - admins only for write
create policy "Admins can manage terms"
  on sponsorship_terms for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage participation"
  on sponsorship_participation for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage warranties"
  on sponsorship_warranties for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage conditions"
  on sponsorship_conditions for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage approvals"
  on sponsorship_approvals for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Admins can manage deal rooms"
  on sponsorship_deal_rooms for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );
