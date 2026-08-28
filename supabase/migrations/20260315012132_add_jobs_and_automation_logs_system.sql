/*
  # Jobs and Automation Logs System

  1. New Tables
    - `scheduled_jobs`
      - `id` (uuid, primary key)
      - `job_key` (text, unique) - unique identifier for the job
      - `title` (text) - display name
      - `description` (text) - job description
      - `frequency` (text) - cron expression or manual
      - `status` (text) - active, paused, disabled
      - `edge_function_name` (text) - corresponding edge function
      - `last_run_at` (timestamptz) - last execution time
      - `next_run_at` (timestamptz) - scheduled next run
      - `last_result` (text) - success, failed, pending
      - `config` (jsonb) - job configuration
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `automation_runs`
      - `id` (uuid, primary key)
      - `job_key` (text) - reference to scheduled job
      - `category` (text) - momentum, refinement, notification, etc.
      - `status` (text) - running, success, failed
      - `started_at` (timestamptz)
      - `completed_at` (timestamptz)
      - `duration_ms` (integer)
      - `records_affected` (integer)
      - `result_message` (text)
      - `error_details` (jsonb)
      - `metadata` (jsonb)

  2. Security
    - Enable RLS on both tables
    - Admin-only access policies (users with role = 'admin')

  3. Indexes
    - Performance indexes for common queries

  4. Initial Data
    - Seed platform automation jobs
*/

CREATE TABLE IF NOT EXISTS scheduled_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_key text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  frequency text DEFAULT 'manual',
  status text DEFAULT 'active',
  edge_function_name text,
  last_run_at timestamptz,
  next_run_at timestamptz,
  last_result text,
  config jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_key text NOT NULL,
  category text NOT NULL,
  status text DEFAULT 'running',
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  duration_ms integer,
  records_affected integer DEFAULT 0,
  result_message text,
  error_details jsonb,
  metadata jsonb DEFAULT '{}'
);

ALTER TABLE scheduled_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view scheduled jobs"
  ON scheduled_jobs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admin can manage scheduled jobs"
  ON scheduled_jobs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admin can view automation runs"
  ON automation_runs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admin can manage automation runs"
  ON automation_runs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_status ON scheduled_jobs(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_next_run ON scheduled_jobs(next_run_at);
CREATE INDEX IF NOT EXISTS idx_automation_runs_job_key ON automation_runs(job_key);
CREATE INDEX IF NOT EXISTS idx_automation_runs_started_at ON automation_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_runs_status ON automation_runs(status);

INSERT INTO scheduled_jobs (job_key, title, description, frequency, edge_function_name, status)
VALUES
  ('health-check', 'Platform Health Check', 'Comprehensive platform health audit', 'daily', 'run-health-check', 'active'),
  ('fix-momentum', 'Momentum Repair', 'Recalculate stale momentum scores', 'manual', 'run-fix-momentum', 'active'),
  ('fix-reputation', 'Reputation Repair', 'Fix broken reputation scores', 'manual', 'run-fix-reputation', 'active'),
  ('notify-users', 'User Notifications', 'Send pending notifications', 'hourly', 'notify-users', 'active'),
  ('extract-knowledge', 'Knowledge Extraction', 'Extract insights from completed triggers', 'daily', 'extract-knowledge', 'active'),
  ('score-ideas', 'Idea Scoring', 'Score and rank submitted ideas', 'manual', 'score-idea', 'active')
ON CONFLICT (job_key) DO NOTHING;
