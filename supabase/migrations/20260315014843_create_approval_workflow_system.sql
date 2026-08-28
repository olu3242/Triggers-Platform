/*
  # Create Approval Workflow System

  1. New Tables
    - approval_requests: Main approval requests for risky automations
    - approval_request_checks: Individual validation checks for each request

  2. Extend Existing Tables
    - Add validation and approval status tracking to ideas and innovation_triggers

  3. Security
    - Enable RLS on all new tables
    - Add appropriate policies for authenticated users and admins
*/

CREATE TABLE IF NOT EXISTS approval_requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  approval_type text NOT NULL,
  status text DEFAULT 'pending',
  requested_by uuid REFERENCES users(id),
  reviewed_by uuid REFERENCES users(id),
  validation_summary jsonb DEFAULT '{}'::jsonb,
  approval_notes text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view approval requests"
  ON approval_requests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage approval requests"
  ON approval_requests FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS approval_request_checks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  approval_request_id uuid REFERENCES approval_requests(id) ON DELETE CASCADE,
  check_key text NOT NULL,
  check_status text NOT NULL,
  message text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE approval_request_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view approval checks"
  ON approval_request_checks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage approval checks"
  ON approval_request_checks FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'validation_status'
  ) THEN
    ALTER TABLE ideas ADD COLUMN validation_status text DEFAULT 'pending';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE ideas ADD COLUMN approval_status text DEFAULT 'not_requested';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'validation_status'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN validation_status text DEFAULT 'pending';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN approval_status text DEFAULT 'not_requested';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS approval_requests_status_idx
  ON approval_requests(status);

CREATE INDEX IF NOT EXISTS approval_requests_entity_idx
  ON approval_requests(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS approval_requests_type_idx
  ON approval_requests(approval_type);
