/*
  # Governance System

  1. New Tables
    - `governance_proposals` - Community governance proposals
      - `id` (uuid, primary key)
      - `title` (text)
      - `description` (text)
      - `proposal_type` (text) - 'funding', 'direction', 'challenge', 'platform', 'rules'
      - `idea_id` (uuid, foreign key to ideas, optional)
      - `created_by` (uuid, foreign key to auth.users)
      - `status` (text) - 'open', 'closed', 'approved', 'rejected'
      - `voting_ends_at` (timestamptz)
      - `metadata` (jsonb)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `governance_votes` - Track user votes on proposals
      - `id` (uuid, primary key)
      - `proposal_id` (uuid, foreign key to governance_proposals)
      - `user_id` (uuid, foreign key to auth.users)
      - `vote` (text) - 'approve', 'reject', 'abstain'
      - `voting_power` (integer) - Based on reputation
      - `comment` (text, optional)
      - `created_at` (timestamptz)
  
  2. Security
    - Enable RLS on both tables
    - Public can view open proposals
    - Authenticated users can vote
    - Only proposal creator can update their own proposals
  
  3. Functions
    - Automatic vote counting and proposal status update
    - Reputation-based voting power calculation
*/

CREATE TABLE IF NOT EXISTS governance_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  proposal_type text NOT NULL CHECK (proposal_type IN ('funding', 'direction', 'challenge', 'platform', 'rules')),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE,
  created_by uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'closed', 'approved', 'rejected')),
  voting_ends_at timestamptz NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE governance_proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view open proposals"
  ON governance_proposals FOR SELECT
  TO public
  USING (status = 'open' OR auth.uid() = created_by);

CREATE POLICY "Authenticated users can create proposals"
  ON governance_proposals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Creators can update own proposals"
  ON governance_proposals FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE TABLE IF NOT EXISTS governance_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid REFERENCES governance_proposals(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  vote text NOT NULL CHECK (vote IN ('approve', 'reject', 'abstain')),
  voting_power integer DEFAULT 1,
  comment text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(proposal_id, user_id)
);

ALTER TABLE governance_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view votes on open proposals"
  ON governance_votes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM governance_proposals
      WHERE id = proposal_id AND status = 'open'
    )
  );

CREATE POLICY "Authenticated users can vote"
  ON governance_votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own votes"
  ON governance_votes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION calculate_voting_power(user_reputation integer)
RETURNS integer AS $$
BEGIN
  IF user_reputation < 100 THEN
    RETURN 1;
  ELSIF user_reputation >= 100 AND user_reputation < 500 THEN
    RETURN 2;
  ELSE
    RETURN 3;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_proposal_status()
RETURNS TRIGGER AS $$
DECLARE
  approve_votes integer;
  reject_votes integer;
  total_votes integer;
BEGIN
  SELECT 
    COALESCE(SUM(CASE WHEN vote = 'approve' THEN voting_power ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN vote = 'reject' THEN voting_power ELSE 0 END), 0),
    COALESCE(SUM(voting_power), 0)
  INTO approve_votes, reject_votes, total_votes
  FROM governance_votes
  WHERE proposal_id = NEW.proposal_id;

  IF total_votes >= 10 THEN
    IF approve_votes > reject_votes * 2 THEN
      UPDATE governance_proposals
      SET status = 'approved', updated_at = now()
      WHERE id = NEW.proposal_id AND status = 'open';
      
      INSERT INTO activity_feed (type, entity_id, user_id, message, metadata)
      VALUES (
        'governance_approved',
        NEW.proposal_id,
        NEW.user_id,
        'Governance proposal approved by community',
        jsonb_build_object(
          'proposal_id', NEW.proposal_id,
          'total_votes', total_votes,
          'approve_votes', approve_votes
        )
      );
    ELSIF reject_votes > approve_votes * 2 THEN
      UPDATE governance_proposals
      SET status = 'rejected', updated_at = now()
      WHERE id = NEW.proposal_id AND status = 'open';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS governance_vote_trigger ON governance_votes;
CREATE TRIGGER governance_vote_trigger
  AFTER INSERT OR UPDATE ON governance_votes
  FOR EACH ROW
  EXECUTE FUNCTION update_proposal_status();

CREATE INDEX IF NOT EXISTS idx_governance_proposals_status ON governance_proposals(status);
CREATE INDEX IF NOT EXISTS idx_governance_proposals_created_by ON governance_proposals(created_by);
CREATE INDEX IF NOT EXISTS idx_governance_votes_proposal_id ON governance_votes(proposal_id);
CREATE INDEX IF NOT EXISTS idx_governance_votes_user_id ON governance_votes(user_id);
