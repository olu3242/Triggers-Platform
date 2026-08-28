/*
  # Create Partner Routing System

  1. New Tables
    - partner_profiles: Partner/sponsor organizations with focus areas and geographic coverage
    - routing_requests: Track routing opportunities sent to partners
    - routing_matches: Individual partner matches for routing requests
    - routing_activity: Activity log for routing events

  2. Extend Existing Tables
    - Add routing status tracking to innovation_triggers

  3. Security
    - Enable RLS on all new tables
    - Add appropriate policies for authenticated users and partners
*/

CREATE TABLE IF NOT EXISTS partner_profiles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  partner_type text NOT NULL,
  focus_areas text[],
  regions text[],
  countries text[],
  funding_min numeric DEFAULT 0,
  funding_max numeric DEFAULT 0,
  active boolean DEFAULT true,
  contact_name text,
  contact_email text,
  owner_user_id uuid REFERENCES users(id),
  website text,
  organization_size text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE partner_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view active partners"
  ON partner_profiles FOR SELECT
  TO authenticated
  USING (active = true OR owner_user_id = auth.uid());

CREATE POLICY "Admins can manage partners"
  ON partner_profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Partners can update own profile"
  ON partner_profiles FOR UPDATE
  TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

CREATE TABLE IF NOT EXISTS routing_requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE,
  routing_type text NOT NULL,
  status text DEFAULT 'pending',
  requested_by uuid REFERENCES users(id),
  reviewed_by uuid REFERENCES users(id),
  routing_score integer DEFAULT 0,
  routing_reason text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE routing_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view routing requests"
  ON routing_requests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage routing requests"
  ON routing_requests FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS routing_matches (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  routing_request_id uuid REFERENCES routing_requests(id) ON DELETE CASCADE,
  partner_id uuid REFERENCES partner_profiles(id) ON DELETE CASCADE,
  match_score integer DEFAULT 0,
  match_reason text,
  status text DEFAULT 'suggested',
  contacted_at timestamptz,
  partner_response text DEFAULT 'waiting',
  partner_response_at timestamptz,
  partner_response_notes text,
  outcome_status text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE routing_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view routing matches"
  ON routing_matches FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = routing_matches.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Partners can update own routing matches"
  ON routing_matches FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM partner_profiles
      WHERE partner_profiles.id = routing_matches.partner_id
      AND partner_profiles.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage routing matches"
  ON routing_matches FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'super_admin')
    )
  );

CREATE TABLE IF NOT EXISTS routing_activity (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  routing_match_id uuid REFERENCES routing_matches(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE routing_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view routing activity"
  ON routing_activity FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create routing activity"
  ON routing_activity FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'routing_status'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN routing_status text DEFAULT 'not_requested';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'routed_at'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN routed_at timestamptz;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS routing_requests_trigger_idx
  ON routing_requests(trigger_id);

CREATE INDEX IF NOT EXISTS routing_matches_request_idx
  ON routing_matches(routing_request_id);

CREATE INDEX IF NOT EXISTS routing_matches_partner_idx
  ON routing_matches(partner_id);
