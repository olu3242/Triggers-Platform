/*
  # IDE Integration System - Phase 1

  ## Purpose
    Brokered IDE access layer for secure portfolio protection
    TRIGGERS = control plane, IDE provider = execution plane
    
  ## New Tables
    1. `ide_providers` - Available IDE providers (VS Code Web, JetBrains, Codespaces)
    2. `connected_code_accounts` - User's connected GitHub/Git accounts
    3. `connected_projects` - Projects/repos explicitly granted and saved
    4. `project_access_policies` - Portfolio protection settings per project
    5. `ide_sessions` - Track IDE launch sessions
    6. `ide_audit_logs` - Audit trail for all IDE actions
  
  ## Security Model
    - Read-only by default
    - Explicit repo grant only
    - No repo contents stored in TRIGGERS
    - Short-lived access tokens
    - Protected portfolio mode default
    - Approval required for write access
  
  ## Workflow
    1. Connect GitHub App
    2. List granted repos only
    3. Save selected project
    4. Launch IDE (VS Code Web)
    5. Audit everything
    6. Request write access (approval required)
*/

-- =====================================================
-- IDE PROVIDERS
-- =====================================================

create table if not exists ide_providers (
  id uuid primary key default gen_random_uuid(),
  provider_key text unique not null,
  provider_name text not null,
  launch_mode text,
  status text default 'active',
  created_at timestamp default now()
);

-- =====================================================
-- CONNECTED CODE ACCOUNTS
-- =====================================================

create table if not exists connected_code_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  provider_key text not null,
  external_account_id text,
  external_username text,
  auth_reference text,
  status text default 'connected',
  created_at timestamp default now()
);

-- =====================================================
-- CONNECTED PROJECTS
-- =====================================================

create table if not exists connected_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  provider_key text not null default 'github',
  repo_owner text not null,
  repo_name text not null,
  repo_full_name text,
  default_branch text default 'main',
  access_mode text default 'read_only',
  visibility text,
  write_enabled boolean default false,
  created_at timestamp default now()
);

-- =====================================================
-- PROJECT ACCESS POLICIES
-- =====================================================

create table if not exists project_access_policies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references connected_projects(id) on delete cascade,
  portfolio_protection_mode text default 'protected',
  requires_approval_for_write boolean default true,
  allow_branch_restrictions boolean default true,
  allow_export boolean default false,
  allow_download boolean default false,
  created_at timestamp default now()
);

-- =====================================================
-- IDE SESSIONS
-- =====================================================

create table if not exists ide_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  project_id uuid references connected_projects(id) on delete cascade,
  provider_key text not null,
  workspace_url text,
  session_status text default 'created',
  launched_at timestamp,
  ended_at timestamp,
  created_at timestamp default now()
);

-- =====================================================
-- IDE AUDIT LOGS
-- =====================================================

create table if not exists ide_audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  project_id uuid references connected_projects(id),
  action_type text not null,
  message text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp default now()
);

-- =====================================================
-- INDEXES
-- =====================================================

create index if not exists connected_code_accounts_user_idx on connected_code_accounts(user_id);
create index if not exists connected_projects_user_idx on connected_projects(user_id);
create index if not exists project_access_policies_project_idx on project_access_policies(project_id);
create index if not exists ide_sessions_user_idx on ide_sessions(user_id);
create index if not exists ide_sessions_project_idx on ide_sessions(project_id);
create index if not exists ide_audit_logs_user_idx on ide_audit_logs(user_id);
create index if not exists ide_audit_logs_project_idx on ide_audit_logs(project_id);

-- =====================================================
-- SEED IDE PROVIDERS
-- =====================================================

insert into ide_providers (provider_key, provider_name, launch_mode, status)
values
  ('vscode_web', 'VS Code Web', 'browser', 'active'),
  ('github_codespaces', 'GitHub Codespaces', 'cloud', 'active'),
  ('jetbrains_remote', 'JetBrains Gateway', 'desktop', 'active')
on conflict (provider_key) do nothing;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table ide_providers enable row level security;
alter table connected_code_accounts enable row level security;
alter table connected_projects enable row level security;
alter table project_access_policies enable row level security;
alter table ide_sessions enable row level security;
alter table ide_audit_logs enable row level security;

-- IDE providers - public read
create policy "Anyone can view IDE providers"
  on ide_providers for select
  to authenticated
  using (status = 'active');

-- Connected code accounts - own only
create policy "Users can view own code accounts"
  on connected_code_accounts for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own code accounts"
  on connected_code_accounts for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own code accounts"
  on connected_code_accounts for update
  to authenticated
  using (user_id = auth.uid());

create policy "Users can delete own code accounts"
  on connected_code_accounts for delete
  to authenticated
  using (user_id = auth.uid());

-- Connected projects - own only
create policy "Users can view own projects"
  on connected_projects for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own projects"
  on connected_projects for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own projects"
  on connected_projects for update
  to authenticated
  using (user_id = auth.uid());

create policy "Users can delete own projects"
  on connected_projects for delete
  to authenticated
  using (user_id = auth.uid());

-- Project access policies - own projects only
create policy "Users can view own project policies"
  on project_access_policies for select
  to authenticated
  using (
    exists (
      select 1 from connected_projects
      where connected_projects.id = project_access_policies.project_id
      and connected_projects.user_id = auth.uid()
    )
  );

create policy "Users can insert project policies"
  on project_access_policies for insert
  to authenticated
  with check (
    exists (
      select 1 from connected_projects
      where connected_projects.id = project_access_policies.project_id
      and connected_projects.user_id = auth.uid()
    )
  );

create policy "Users can update own project policies"
  on project_access_policies for update
  to authenticated
  using (
    exists (
      select 1 from connected_projects
      where connected_projects.id = project_access_policies.project_id
      and connected_projects.user_id = auth.uid()
    )
  );

-- IDE sessions - own only
create policy "Users can view own IDE sessions"
  on ide_sessions for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own IDE sessions"
  on ide_sessions for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own IDE sessions"
  on ide_sessions for update
  to authenticated
  using (user_id = auth.uid());

-- IDE audit logs - own only
create policy "Users can view own audit logs"
  on ide_audit_logs for select
  to authenticated
  using (user_id = auth.uid());

create policy "Admins can view all audit logs"
  on ide_audit_logs for select
  to authenticated
  using (
    exists (
      select 1 from users
      where users.id = auth.uid()
      and users.role in ('admin', 'super_admin')
    )
  );

create policy "Users can insert own audit logs"
  on ide_audit_logs for insert
  to authenticated
  with check (user_id = auth.uid());
