/*
  # Growth Engine and Knowledge Engine Schema

  ## Overview
  Extends the TRIGGERS platform with viral growth mechanisms (referrals, invites, 
  university chapters) and a knowledge engine that captures and shares innovation 
  insights (knowledge entries, playbooks, AI-powered search).

  ## New Tables

  ### referrals
  - `id` (uuid, primary key) - Referral identifier
  - `referrer_id` (uuid, foreign key) - User who sent the referral
  - `referred_user` (uuid, foreign key) - User who was referred
  - `rewarded` (boolean) - Whether reward has been given
  - `created_at` (timestamptz) - Referral timestamp

  ### invites
  - `id` (uuid, primary key) - Invite identifier
  - `trigger_id` (uuid, foreign key) - Trigger being invited to
  - `sender_id` (uuid, foreign key) - User sending invite
  - `recipient_email` (text) - Email of invitee
  - `status` (text) - Invite status (pending, accepted, declined)
  - `created_at` (timestamptz) - Invite timestamp

  ### universities
  - `id` (uuid, primary key) - University identifier
  - `name` (text) - University name
  - `country` (text) - Country location
  - `city` (text) - City location
  - `created_at` (timestamptz) - Registration date

  ### university_chapters
  - `id` (uuid, primary key) - Chapter identifier
  - `university_id` (uuid, foreign key) - Associated university
  - `leader_id` (uuid, foreign key) - Chapter leader
  - `members` (integer) - Member count
  - `created_at` (timestamptz) - Chapter creation date

  ### knowledge_entries
  - `id` (uuid, primary key) - Knowledge entry identifier
  - `trigger_id` (uuid, foreign key) - Source trigger
  - `title` (text) - Entry title
  - `problem` (text) - Problem description
  - `solution` (text) - Solution description
  - `execution_steps` (text) - Steps taken
  - `lessons_learned` (text) - Key lessons
  - `impact_summary` (text) - Impact achieved
  - `created_at` (timestamptz) - Entry timestamp

  ### playbooks
  - `id` (uuid, primary key) - Playbook identifier
  - `title` (text) - Playbook title
  - `description` (text) - Playbook description
  - `steps` (jsonb) - Step-by-step instructions
  - `category` (text) - Playbook category
  - `created_at` (timestamptz) - Creation timestamp

  ### graph_edges
  - `id` (uuid, primary key) - Edge identifier
  - `source_id` (uuid) - Source node ID
  - `target_id` (uuid) - Target node ID
  - `relation` (text) - Relationship type
  - `created_at` (timestamptz) - Edge creation timestamp

  ## Security
  - Enable RLS on all tables
  - Referrals are private to users
  - Invites visible to sender and recipient
  - Universities and chapters are publicly viewable
  - Knowledge entries and playbooks are public
  - Graph edges are public for visualization
*/

-- Create referrals table
CREATE TABLE IF NOT EXISTS referrals (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  referred_user uuid REFERENCES users(id) ON DELETE CASCADE,
  rewarded boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create invites table
CREATE TABLE IF NOT EXISTS invites (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  recipient_email text NOT NULL,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- Create universities table
CREATE TABLE IF NOT EXISTS universities (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  country text,
  city text,
  created_at timestamptz DEFAULT now()
);

-- Create university_chapters table
CREATE TABLE IF NOT EXISTS university_chapters (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
  leader_id uuid REFERENCES users(id) ON DELETE SET NULL,
  members integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create knowledge_entries table
CREATE TABLE IF NOT EXISTS knowledge_entries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE SET NULL,
  title text NOT NULL,
  problem text,
  solution text,
  execution_steps text,
  lessons_learned text,
  impact_summary text,
  created_at timestamptz DEFAULT now()
);

-- Create playbooks table
CREATE TABLE IF NOT EXISTS playbooks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text,
  steps jsonb DEFAULT '[]'::jsonb,
  category text,
  created_at timestamptz DEFAULT now()
);

-- Create graph_edges table
CREATE TABLE IF NOT EXISTS graph_edges (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id uuid NOT NULL,
  target_id uuid NOT NULL,
  relation text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE university_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE playbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE graph_edges ENABLE ROW LEVEL SECURITY;

-- Referrals policies
CREATE POLICY "Users can view own referrals"
  ON referrals FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referred_user);

CREATE POLICY "Users can create referrals"
  ON referrals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = referrer_id);

-- Invites policies
CREATE POLICY "Users can view own invites"
  ON invites FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id);

CREATE POLICY "Users can create invites"
  ON invites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own invites"
  ON invites FOR UPDATE
  TO authenticated
  USING (auth.uid() = sender_id)
  WITH CHECK (auth.uid() = sender_id);

-- Universities policies
CREATE POLICY "Anyone can view universities"
  ON universities FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create universities"
  ON universities FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- University chapters policies
CREATE POLICY "Anyone can view chapters"
  ON university_chapters FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create chapters"
  ON university_chapters FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Chapter leaders can update chapters"
  ON university_chapters FOR UPDATE
  TO authenticated
  USING (auth.uid() = leader_id)
  WITH CHECK (auth.uid() = leader_id);

-- Knowledge entries policies
CREATE POLICY "Anyone can view knowledge entries"
  ON knowledge_entries FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create knowledge"
  ON knowledge_entries FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Playbooks policies
CREATE POLICY "Anyone can view playbooks"
  ON playbooks FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create playbooks"
  ON playbooks FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Graph edges policies
CREATE POLICY "Anyone can view graph edges"
  ON graph_edges FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create edges"
  ON graph_edges FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred ON referrals(referred_user);
CREATE INDEX IF NOT EXISTS idx_invites_trigger ON invites(trigger_id);
CREATE INDEX IF NOT EXISTS idx_invites_sender ON invites(sender_id);
CREATE INDEX IF NOT EXISTS idx_invites_status ON invites(status);
CREATE INDEX IF NOT EXISTS idx_university_chapters_university ON university_chapters(university_id);
CREATE INDEX IF NOT EXISTS idx_university_chapters_leader ON university_chapters(leader_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_trigger ON knowledge_entries(trigger_id);
CREATE INDEX IF NOT EXISTS idx_playbooks_category ON playbooks(category);
CREATE INDEX IF NOT EXISTS idx_graph_edges_source ON graph_edges(source_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_target ON graph_edges(target_id);

-- Function to reward referrals
CREATE OR REPLACE FUNCTION reward_referral()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.referred_user IS NOT NULL AND NOT NEW.rewarded THEN
    INSERT INTO tokens (user_id, amount, reason)
    VALUES (NEW.referrer_id, 50, 'Referral bonus');

    UPDATE referrals
    SET rewarded = true
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic referral rewards
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'referral_reward_trigger'
  ) THEN
    CREATE TRIGGER referral_reward_trigger
      AFTER INSERT OR UPDATE ON referrals
      FOR EACH ROW
      EXECUTE FUNCTION reward_referral();
  END IF;
END $$;

-- Function to create graph edges when relationships form
CREATE OR REPLACE FUNCTION create_graph_edge()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'ideas' THEN
    INSERT INTO graph_edges (source_id, target_id, relation)
    VALUES (NEW.submitted_by, NEW.id, 'submitted');
  ELSIF TG_TABLE_NAME = 'innovation_triggers' AND NEW.idea_id IS NOT NULL THEN
    INSERT INTO graph_edges (source_id, target_id, relation)
    VALUES (NEW.idea_id, NEW.id, 'activated');
  ELSIF TG_TABLE_NAME = 'squads' THEN
    INSERT INTO graph_edges (source_id, target_id, relation)
    VALUES (NEW.user_id, NEW.trigger_id, 'joined');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for automatic graph edge creation
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'ideas_graph_edge'
  ) THEN
    CREATE TRIGGER ideas_graph_edge
      AFTER INSERT ON ideas
      FOR EACH ROW
      EXECUTE FUNCTION create_graph_edge();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'triggers_graph_edge'
  ) THEN
    CREATE TRIGGER triggers_graph_edge
      AFTER INSERT ON innovation_triggers
      FOR EACH ROW
      EXECUTE FUNCTION create_graph_edge();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'squads_graph_edge'
  ) THEN
    CREATE TRIGGER squads_graph_edge
      AFTER INSERT ON squads
      FOR EACH ROW
      EXECUTE FUNCTION create_graph_edge();
  END IF;
END $$;