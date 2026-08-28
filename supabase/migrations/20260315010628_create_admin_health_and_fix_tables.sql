/*
  # Create Admin Health Check and Fix Center Tables

  This migration creates the supporting database tables for the admin system:
  - Platform health checks tracking
  - Health issues detection and logging
  - Admin fix runs tracking
  - Fix run item details

  ## New Tables

  ### `platform_health_checks`
  Stores results of platform health check runs
  - `id` (uuid, primary key)
  - `status` (text) - overall health status: 'healthy', 'warning', 'critical'
  - `score` (integer) - health score 0-100
  - `passed_count` (integer) - number of checks that passed
  - `warning_count` (integer) - number of warnings
  - `critical_count` (integer) - number of critical issues
  - `summary` (jsonb) - detailed summary of the health check
  - `created_at` (timestamptz)

  ### `platform_health_issues`
  Stores individual issues detected during health checks
  - `id` (uuid, primary key)
  - `health_check_id` (uuid) - references platform_health_checks
  - `category` (text) - issue category: 'automation', 'data', 'refinement', etc.
  - `severity` (text) - 'low', 'warning', 'critical'
  - `issue_key` (text) - unique identifier for the type of issue
  - `message` (text) - human-readable issue description
  - `metadata` (jsonb) - additional issue details and context
  - `created_at` (timestamptz)

  ### `admin_fix_runs`
  Tracks execution of admin fix operations
  - `id` (uuid, primary key)
  - `fix_key` (text) - unique identifier for the fix type
  - `category` (text) - fix category: 'momentum', 'activation', etc.
  - `status` (text) - 'running', 'success', 'error'
  - `records_affected` (integer) - number of records modified
  - `triggered_by` (uuid) - admin user who triggered the fix
  - `result_message` (text) - result or error message
  - `created_at` (timestamptz)

  ### `admin_fix_run_items`
  Stores details of individual items processed in a fix run
  - `id` (uuid, primary key)
  - `fix_run_id` (uuid) - references admin_fix_runs
  - `entity_type` (text) - type of entity: 'idea', 'trigger', 'user', etc.
  - `entity_id` (uuid) - id of the affected entity
  - `action_taken` (text) - description of the action performed
  - `status` (text) - 'success', 'error', 'skipped'
  - `created_at` (timestamptz)

  ## Security

  - Enable RLS on all tables
  - Only admin users can access these tables
  - Read and write policies restricted to admin role
*/

CREATE TABLE IF NOT EXISTS platform_health_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL CHECK (status IN ('healthy', 'warning', 'critical')),
  score integer NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  passed_count integer NOT NULL DEFAULT 0,
  warning_count integer NOT NULL DEFAULT 0,
  critical_count integer NOT NULL DEFAULT 0,
  summary jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_health_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  health_check_id uuid REFERENCES platform_health_checks(id) ON DELETE CASCADE,
  category text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'warning', 'critical')),
  issue_key text NOT NULL,
  message text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_fix_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fix_key text NOT NULL,
  category text NOT NULL,
  status text NOT NULL CHECK (status IN ('running', 'success', 'error')),
  records_affected integer DEFAULT 0,
  triggered_by uuid REFERENCES auth.users(id),
  result_message text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_fix_run_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fix_run_id uuid REFERENCES admin_fix_runs(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_id uuid,
  action_taken text NOT NULL,
  status text NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE platform_health_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_health_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_fix_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_fix_run_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view health checks"
  ON platform_health_checks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert health checks"
  ON platform_health_checks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can view health issues"
  ON platform_health_issues FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert health issues"
  ON platform_health_issues FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can view fix runs"
  ON admin_fix_runs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert fix runs"
  ON admin_fix_runs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can view fix run items"
  ON admin_fix_run_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert fix run items"
  ON admin_fix_run_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_health_issues_check_id ON platform_health_issues(health_check_id);
CREATE INDEX IF NOT EXISTS idx_health_issues_severity ON platform_health_issues(severity);
CREATE INDEX IF NOT EXISTS idx_fix_runs_category ON admin_fix_runs(category);
CREATE INDEX IF NOT EXISTS idx_fix_runs_status ON admin_fix_runs(status);
CREATE INDEX IF NOT EXISTS idx_fix_run_items_run_id ON admin_fix_run_items(fix_run_id);
