/*
  # Gamified Trigger Voting System

  1. New Tables
    - `trigger_votes` - Track user votes on ideas and triggers
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `idea_id` (uuid, foreign key to ideas, optional)
      - `trigger_id` (uuid, foreign key to triggers, optional - future use)
      - `vote_type` (text) - 'upward' or 'try_again'
      - `created_at` (timestamptz)
  
  2. Updates to Existing Tables
    - Add momentum tracking fields to ideas table:
      - `upward_triggers` (integer)
      - `try_again_triggers` (integer)
      - `momentum_score` (integer)
  
  3. Security
    - Enable RLS on trigger_votes
    - Authenticated users can vote
    - Users can only vote once per idea
    - Public can view vote counts
  
  4. Functions
    - Automatic momentum score calculation
    - Trigger activation at threshold
    - Timeline event creation for milestones
*/

CREATE TABLE IF NOT EXISTS trigger_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE,
  trigger_id uuid,
  vote_type text NOT NULL CHECK (vote_type IN ('upward', 'try_again')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, idea_id)
);

ALTER TABLE trigger_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view votes"
  ON trigger_votes FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can vote"
  ON trigger_votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own votes"
  ON trigger_votes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own votes"
  ON trigger_votes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'upward_triggers'
  ) THEN
    ALTER TABLE ideas ADD COLUMN upward_triggers integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'try_again_triggers'
  ) THEN
    ALTER TABLE ideas ADD COLUMN try_again_triggers integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'momentum_score'
  ) THEN
    ALTER TABLE ideas ADD COLUMN momentum_score integer DEFAULT 0;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION update_idea_momentum()
RETURNS TRIGGER AS $$
DECLARE
  upward_count integer;
  try_again_count integer;
  new_momentum integer;
  current_score integer;
  idea_impact_score integer;
  idea_status text;
BEGIN
  SELECT 
    COALESCE(SUM(CASE WHEN vote_type = 'upward' THEN 1 ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN vote_type = 'try_again' THEN 1 ELSE 0 END), 0)
  INTO upward_count, try_again_count
  FROM trigger_votes
  WHERE idea_id = COALESCE(NEW.idea_id, OLD.idea_id);

  new_momentum := upward_count - try_again_count;

  UPDATE ideas
  SET 
    upward_triggers = upward_count,
    try_again_triggers = try_again_count,
    momentum_score = new_momentum
  WHERE id = COALESCE(NEW.idea_id, OLD.idea_id);

  SELECT momentum_score, impact_score, status
  INTO current_score, idea_impact_score, idea_status
  FROM ideas
  WHERE id = COALESCE(NEW.idea_id, OLD.idea_id);

  IF current_score >= 50 AND idea_impact_score >= 70 AND idea_status != 'triggered' THEN
    UPDATE ideas
    SET status = 'triggered'
    WHERE id = COALESCE(NEW.idea_id, OLD.idea_id);

    INSERT INTO activity_feed (type, entity_id, user_id, message, metadata)
    VALUES (
      'trigger_activated',
      COALESCE(NEW.idea_id, OLD.idea_id),
      COALESCE(NEW.user_id, OLD.user_id),
      'Trigger activated by community momentum',
      jsonb_build_object(
        'idea_id', COALESCE(NEW.idea_id, OLD.idea_id),
        'momentum_score', new_momentum,
        'impact_score', idea_impact_score
      )
    );
  END IF;

  IF NEW IS NOT NULL AND upward_count % 10 = 0 AND upward_count > 0 THEN
    INSERT INTO activity_feed (type, entity_id, user_id, message, metadata)
    VALUES (
      'momentum_milestone',
      NEW.idea_id,
      NEW.user_id,
      'Community momentum increased',
      jsonb_build_object(
        'idea_id', NEW.idea_id,
        'upward_triggers', upward_count,
        'momentum_score', new_momentum
      )
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_votes_momentum_trigger ON trigger_votes;
CREATE TRIGGER trigger_votes_momentum_trigger
  AFTER INSERT OR UPDATE OR DELETE ON trigger_votes
  FOR EACH ROW
  EXECUTE FUNCTION update_idea_momentum();

CREATE INDEX IF NOT EXISTS idx_trigger_votes_idea_id ON trigger_votes(idea_id);
CREATE INDEX IF NOT EXISTS idx_trigger_votes_user_id ON trigger_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_trigger_votes_vote_type ON trigger_votes(vote_type);
CREATE INDEX IF NOT EXISTS idx_ideas_momentum_score ON ideas(momentum_score);
