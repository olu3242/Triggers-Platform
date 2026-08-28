/*
  # Create Partner Onboarding and Analytics System

  1. New Tables
    - partner_onboarding: Track partner onboarding progress
    - partner_contacts: Contact information for partners
    - partner_documents: Document storage for partners
    - partner_activity: Activity log for partner actions
    - partner_performance_metrics: Performance analytics for partners
    - routing_analytics_snapshots: Aggregated routing intelligence data

  2. Extend Existing Tables
    - Add onboarding and approval status to partner_profiles

  3. Security
    - Enable RLS on all new tables
    - Add appropriate policies for partners and admins
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_profiles' AND column_name = 'onboarding_status'
  ) THEN
    ALTER TABLE partner_profiles ADD COLUMN onboarding_status text DEFAULT 'pending';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_profiles' AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE partner_profiles ADD COLUMN approval_status text DEFAULT 'not_requested';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_profiles' AND column_name = 'validation_status'
  ) THEN
    ALTER TABLE partner_profiles ADD COLUMN validation_status text DEFAULT 'pending';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_profiles' AND column_name = 'approved_at'
  ) THEN
    ALTER TABLE partner_profiles ADD COLUMN approved_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_profiles' AND column_name = 'activated_at'
  ) THEN
    ALTER TABLE partner_profiles ADD COLUMN activated_at timestamptz;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS partner_onboarding (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE UNIQUE,
  welcome_message text,
  onboarding_steps jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE partner_onboarding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partners can view own onboarding"
  ON partner_onboarding FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = partner_onboarding.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage partner onboarding"
  ON partner_onboarding FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS partner_contacts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  title text,
  phone text,
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE partner_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partners can manage own contacts"
  ON partner_contacts FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = partner_contacts.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view partner contacts"
  ON partner_contacts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS partner_documents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE,
  document_type text,
  document_name text,
  file_url text,
  status text DEFAULT 'uploaded',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE partner_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partners can manage own documents"
  ON partner_documents FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = partner_documents.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view partner documents"
  ON partner_documents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS partner_activity (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE partner_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partners can view own activity"
  ON partner_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = partner_activity.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all partner activity"
  ON partner_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Authenticated users can create partner activity"
  ON partner_activity FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS partner_performance_metrics (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE UNIQUE,
  total_matches integer DEFAULT 0,
  total_contacted integer DEFAULT 0,
  total_interested integer DEFAULT 0,
  total_declined integer DEFAULT 0,
  total_follow_up integer DEFAULT 0,
  acceptance_rate numeric DEFAULT 0,
  avg_response_hours numeric DEFAULT 0,
  last_calculated_at timestamptz DEFAULT now()
);

ALTER TABLE partner_performance_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view partner performance"
  ON partner_performance_metrics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage partner performance"
  ON partner_performance_metrics FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS routing_analytics_snapshots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  snapshot_type text NOT NULL,
  snapshot_key text NOT NULL,
  metric_value numeric DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE routing_analytics_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view routing analytics"
  ON routing_analytics_snapshots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage routing analytics"
  ON routing_analytics_snapshots FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE INDEX IF NOT EXISTS partner_onboarding_partner_idx
  ON partner_onboarding(partner_id);

CREATE INDEX IF NOT EXISTS partner_contacts_partner_idx
  ON partner_contacts(partner_id);

CREATE INDEX IF NOT EXISTS partner_activity_partner_idx
  ON partner_activity(partner_id);

CREATE INDEX IF NOT EXISTS partner_performance_partner_idx
  ON partner_performance_metrics(partner_id);

CREATE INDEX IF NOT EXISTS routing_analytics_type_idx
  ON routing_analytics_snapshots(snapshot_type, snapshot_key);
