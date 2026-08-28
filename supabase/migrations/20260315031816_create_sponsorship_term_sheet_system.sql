/*
  # TRIGGERS Sponsorship Term Sheet Generator + Approval Workflow

  ## Purpose
    Complete term sheet generation and approval system for standardizing sponsor deals
    Includes templates, term sheets, sections, approvals, and commercial presets
    
  ## New Tables
    1. `sponsorship_term_templates` - Reusable term sheet templates by sponsor class
    2. `sponsorship_term_sheets` - Generated term sheets with participation models
    3. `sponsorship_term_sheet_approvals` - Approval workflow for term sheets
    4. `sponsorship_term_sheet_sections` - Structured sections for term sheets
  
  ## Default Commercial Presets
    - Standard Funding: Activation Fee + 10% Success Fee
    - Venture Build: Activation Fee + 10% Success Fee + 3% Equity
    - Revenue Share Alternative: 7% Revenue Share until 2x cap
    - Hybrid: Activation Fee + 10% Success Fee + 3% Equity
  
  ## Default Legal Posture
    - Lawful use only
    - Anti-violence / anti-extremism
    - Anti-corruption / sanctions compliance
    - Ethical AI / responsible innovation
    - No outcome guarantee
    - Founder retains pre-existing IP
    - TRIGGERS participation applies where materially involved
*/

-- =====================================================
-- SPONSORSHIP TERM TEMPLATES
-- =====================================================

create table if not exists sponsorship_term_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text unique not null,
  template_name text not null,
  sponsor_class text not null,
  default_term_length_months integer default 6,
  default_success_fee_percent numeric default 10,
  default_equity_percent numeric default 0,
  default_revenue_share_percent numeric default 0,
  default_revenue_share_cap_multiple numeric default 0,
  exclusivity_default text default 'non-exclusive',
  lawful_use_text text,
  ip_ownership_text text,
  commercialization_text text,
  termination_text text,
  active boolean default true,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP TERM SHEETS
-- =====================================================

create table if not exists sponsorship_term_sheets (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid references sponsorship_commitments(id) on delete cascade,
  template_id uuid references sponsorship_term_templates(id) on delete set null,
  sheet_title text not null,
  sponsor_class text not null,
  term_length_months integer default 6,
  activation_fee numeric default 0,
  success_fee_percent numeric default 10,
  equity_percent numeric default 0,
  revenue_share_percent numeric default 0,
  revenue_share_cap_multiple numeric default 0,
  exclusivity_scope text default 'non-exclusive',
  lawful_use_clause text,
  ip_ownership_clause text,
  commercialization_clause text,
  termination_clause text,
  summary jsonb default '{}'::jsonb,
  status text default 'draft',
  created_by uuid references users(id),
  created_at timestamp default now(),
  approved_at timestamp
);

-- =====================================================
-- SPONSORSHIP TERM SHEET APPROVALS
-- =====================================================

create table if not exists sponsorship_term_sheet_approvals (
  id uuid primary key default gen_random_uuid(),
  term_sheet_id uuid references sponsorship_term_sheets(id) on delete cascade,
  approval_status text default 'pending',
  approved_by uuid references users(id),
  approval_notes text,
  approved_at timestamp,
  created_at timestamp default now()
);

-- =====================================================
-- SPONSORSHIP TERM SHEET SECTIONS
-- =====================================================

create table if not exists sponsorship_term_sheet_sections (
  id uuid primary key default gen_random_uuid(),
  term_sheet_id uuid references sponsorship_term_sheets(id) on delete cascade,
  section_key text not null,
  section_title text not null,
  section_content text,
  sort_order integer default 1,
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists sponsorship_term_sheets_commitment_idx on sponsorship_term_sheets(commitment_id);
create index if not exists sponsorship_term_sheet_approvals_sheet_idx on sponsorship_term_sheet_approvals(term_sheet_id);
create index if not exists sponsorship_term_sheet_sections_sheet_idx on sponsorship_term_sheet_sections(term_sheet_id);

-- =====================================================
-- SEED DEFAULT TEMPLATES
-- =====================================================

insert into sponsorship_term_templates (
  template_key,
  template_name,
  sponsor_class,
  default_term_length_months,
  default_success_fee_percent,
  default_equity_percent,
  default_revenue_share_percent,
  default_revenue_share_cap_multiple,
  exclusivity_default,
  lawful_use_text,
  ip_ownership_text,
  commercialization_text,
  termination_text,
  active
)
values
(
  'funding_default',
  'Standard Funding Template',
  'funding',
  6,
  10,
  0,
  0,
  0,
  'non-exclusive',
  'Funds and support must be used solely for lawful, peaceful, ethical, and socially responsible purposes. No support may be used for violence, terrorism, civil unrest incitement, unlawful overthrow, extremist activity, corruption, or any prohibited purpose.',
  'Founders retain ownership of pre-existing IP unless otherwise agreed in writing. Project-specific IP created during the sponsorship period shall be governed by separately agreed schedules where applicable.',
  'TRIGGERS may receive activation fees and success-based participation where platform-attributed opportunities, funding, contracts, or commercialization pathways are secured. Platform participation applies where TRIGGERS materially contributes to validation, execution, or go-to-market support.',
  'Either party may terminate for material breach, legal risk, reputational harm, or policy violation subject to applicable cure periods. TRIGGERS may suspend or terminate access where platform integrity, public trust, or compliance is at risk.',
  true
),
(
  'strategic_default',
  'Strategic Sponsor Template',
  'strategic',
  6,
  10,
  0,
  0,
  0,
  'non-exclusive',
  'Support may not be used for unlawful, violent, extremist, corrupt, or prohibited purposes. All parties must comply with anti-corruption, sanctions, and anti-money-laundering obligations.',
  'Pre-existing IP remains with originating party. Co-created deliverables, strategic materials, and pilot outputs shall be subject to agreed IP schedules.',
  'Strategic access, pilot support, distribution assistance, and institutional endorsement shall be governed by the approved activation scope. TRIGGERS participation includes activation fees and success-based fees on platform-attributed strategic value.',
  'TRIGGERS may suspend access or terminate for policy violations, compliance failures, trust risks, or material scope changes. Termination does not relieve parties of obligations accrued prior to termination.',
  true
),
(
  'venture_build_default',
  'Venture Build Template',
  'venture_build',
  12,
  10,
  3,
  0,
  0,
  'non-exclusive unless separately negotiated',
  'All parties must comply with lawful-use requirements, anti-violence obligations, anti-corruption standards, sanctions compliance, and responsible innovation policies including ethical AI and human oversight where applicable.',
  'Founders retain pre-existing IP. Venture-build participation, equity, revenue share, or platform/advisory rights apply only as expressly scheduled. IP created during productization shall be governed by the agreed participation model.',
  'TRIGGERS may receive activation fee, success fee, and optional platform/advisory equity where materially involved in productization, squad formation, execution orchestration, pilot deployment, or go-to-market support. Default participation: 3-5% equity or 7% revenue share until 2x cap.',
  'Termination rights apply for breach, non-performance, trust risk, material scope change, or regulatory/legal concerns. Equity or revenue participation vests according to milestone completion and contribution schedules.',
  true
),
(
  'enablement_default',
  'Enablement Sponsor Template',
  'enablement',
  6,
  10,
  0,
  7,
  2,
  'non-exclusive',
  'Enablement resources may only be used in compliance with law, platform policies, safety obligations, and responsible innovation standards. Resources may not be used for prohibited, unlawful, or harmful purposes.',
  'Ownership of pre-existing IP remains unchanged. Enablement provision does not itself transfer IP rights unless separately documented. Tools, credits, and resources are licensed for approved use only.',
  'In-kind tools, cloud credits, AI resources, mentorship, or compliance support may be linked to adoption milestones, pilot deployments, or commercialization goals. TRIGGERS may receive success fees or revenue share where platform-enabled commercialization occurs.',
  'TRIGGERS may revoke or suspend enablement-linked benefits if conditions are breached, compliance fails, or misuse occurs. Termination does not entitle parties to continued access to in-kind resources.',
  true
)
on conflict (template_key) do nothing;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table sponsorship_term_templates enable row level security;
alter table sponsorship_term_sheets enable row level security;
alter table sponsorship_term_sheet_approvals enable row level security;
alter table sponsorship_term_sheet_sections enable row level security;

-- Term templates - admins only
create policy "Admins can manage term templates"
  on sponsorship_term_templates for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Term sheets - admins only for management
create policy "Admins can manage term sheets"
  on sponsorship_term_sheets for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Term sheet approvals - admins only
create policy "Admins can manage term sheet approvals"
  on sponsorship_term_sheet_approvals for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

-- Term sheet sections - admins only
create policy "Admins can manage term sheet sections"
  on sponsorship_term_sheet_sections for all
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );
