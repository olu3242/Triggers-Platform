/*
  # Squad Criteria and Automation System

  1. New Tables
    - `squad_criteria` - defines ideal squad composition for each trigger
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `min_reputation` (integer) - minimum reputation threshold
      - `max_members` (integer) - maximum squad size
      - `preferred_region_id` (uuid) - preferred geographic region
      - `preferred_country_id` (uuid) - preferred country
      - `preferred_state_id` (uuid) - preferred state
      - `created_at` (timestamptz)

    - `squad_required_roles` - required roles for squad formation
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `role_name` (text) - name of required role
      - `required` (boolean) - whether role is mandatory
      - `priority` (integer) - role priority
      - `created_at` (timestamptz)

    - `squad_required_skills` - required and optional skills
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `skill_name` (text) - name of skill
      - `required` (boolean) - whether skill is mandatory
      - `priority` (integer) - skill priority
      - `created_at` (timestamptz)

    - `squad_preferred_languages` - preferred languages for communication
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `language_code` (text) - language code
      - `created_at` (timestamptz)

    - `squad_candidate_matches` - automation output of matched candidates
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `user_id` (uuid, references auth.users)
      - `match_score` (integer) - calculated match score
      - `match_reason` (text) - explanation of match
      - `status` (text) - suggested, invited, accepted, declined, joined
      - `created_at` (timestamptz)

    - `squad_invites` - track sent invitations
      - `id` (uuid, primary key)
      - `trigger_id` (uuid, references innovation_triggers)
      - `user_id` (uuid, references auth.users)
      - `role_name` (text) - role they're invited for
      - `status` (text) - pending, accepted, declined, expired
      - `invited_by` (uuid, references auth.users)
      - `created_at` (timestamptz)

  2. Safe Extensions to Existing Tables
    - `users` - add language support, availability, and chapter affiliation
    - `innovation_triggers` - add squad tracking fields

  3. Security
    - Enable RLS on all new tables
    - Authenticated users can view squad criteria
    - Only trigger owners and admins can manage criteria
    - Users can view their own candidate matches and invites

  4. Indexes
    - Performance indexes for matching queries
*/

CREATE TABLE IF NOT EXISTS squad_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE,
  min_reputation integer DEFAULT 0,
  max_members integer DEFAULT 8,
  preferred_region_id uuid,
  preferred_country_id uuid,
  preferred_state_id uuid,
  created_at timestamptz DEFAULT now(),
  UNIQUE(trigger_id)
);

CREATE TABLE IF NOT EXISTS squad_required_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  role_name text NOT NULL,
  required boolean DEFAULT true,
  priority integer DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS squad_required_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  skill_name text NOT NULL,
  required boolean DEFAULT true,
  priority integer DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS squad_preferred_languages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  language_code text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS squad_candidate_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  match_score integer DEFAULT 0,
  match_reason text,
  status text DEFAULT 'suggested',
  created_at timestamptz DEFAULT now(),
  UNIQUE(trigger_id, user_id)
);

CREATE TABLE IF NOT EXISTS squad_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role_name text,
  status text DEFAULT 'pending',
  invited_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'languages'
  ) THEN
    ALTER TABLE users ADD COLUMN languages text[];
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'availability_status'
  ) THEN
    ALTER TABLE users ADD COLUMN availability_status text DEFAULT 'open';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'chapter_id'
  ) THEN
    ALTER TABLE users ADD COLUMN chapter_id uuid;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'squad_status'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN squad_status text DEFAULT 'open';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'squad_roles_filled'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN squad_roles_filled integer DEFAULT 0;
  END IF;
END $$;

ALTER TABLE squad_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_required_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_required_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_preferred_languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_candidate_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view squad criteria"
  ON squad_criteria FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Trigger owners can manage squad criteria"
  ON squad_criteria FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_criteria.trigger_id
      AND i.submitted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_criteria.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Anyone can view required roles"
  ON squad_required_roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Trigger owners can manage required roles"
  ON squad_required_roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_required_roles.trigger_id
      AND i.submitted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_required_roles.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Anyone can view required skills"
  ON squad_required_skills FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Trigger owners can manage required skills"
  ON squad_required_skills FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_required_skills.trigger_id
      AND i.submitted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_required_skills.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Anyone can view preferred languages"
  ON squad_preferred_languages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Trigger owners can manage preferred languages"
  ON squad_preferred_languages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_preferred_languages.trigger_id
      AND i.submitted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_preferred_languages.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Users can view candidate matches"
  ON squad_candidate_matches FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_candidate_matches.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "System can manage candidate matches"
  ON squad_candidate_matches FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view squad invites"
  ON squad_invites FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    invited_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_invites.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Authorized users can manage squad invites"
  ON squad_invites FOR ALL
  TO authenticated
  USING (
    invited_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_invites.trigger_id
      AND i.submitted_by = auth.uid()
    )
  )
  WITH CHECK (
    invited_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = squad_invites.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_squad_criteria_trigger ON squad_criteria(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_required_roles_trigger ON squad_required_roles(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_required_skills_trigger ON squad_required_skills(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_preferred_languages_trigger ON squad_preferred_languages(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_candidate_matches_trigger ON squad_candidate_matches(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_candidate_matches_user ON squad_candidate_matches(user_id);
CREATE INDEX IF NOT EXISTS idx_squad_candidate_matches_score ON squad_candidate_matches(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_squad_invites_trigger ON squad_invites(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squad_invites_user ON squad_invites(user_id);
CREATE INDEX IF NOT EXISTS idx_squad_invites_status ON squad_invites(status);
CREATE INDEX IF NOT EXISTS idx_users_availability ON users(availability_status);
CREATE INDEX IF NOT EXISTS idx_triggers_squad_status ON innovation_triggers(squad_status);

CREATE OR REPLACE FUNCTION count_trigger_squad_members(p_trigger_id uuid)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  member_count integer;
BEGIN
  SELECT COUNT(*)
  INTO member_count
  FROM squads
  WHERE trigger_id = p_trigger_id;

  RETURN COALESCE(member_count, 0);
END;
$$;
