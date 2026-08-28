/*
  # Try Again Insights Panel - Feedback Pattern Analysis

  ## Overview
  This migration adds the ability to track common feedback themes from Try Again votes,
  allowing builders to understand what needs improvement before refining their ideas.

  ## New Tables

  ### trigger_vote_feedback
  - `id` (uuid, primary key) - Unique feedback identifier
  - `vote_id` (uuid, foreign key) - Associated Try Again vote
  - `idea_id` (uuid, foreign key) - Idea being voted on
  - `user_id` (uuid, foreign key) - User providing feedback
  - `feedback_category` (text) - Category: 'scope', 'feasibility', 'impact', 'pilot', 'resources', 'timeline', 'other'
  - `feedback_text` (text, optional) - Additional context
  - `created_at` (timestamptz) - Feedback timestamp

  ## New Functions

  ### get_idea_feedback_insights
  - Returns aggregated feedback patterns for an idea
  - Groups by category and shows counts
  - Helps builders understand what to refine

  ## Security
  - Enable RLS on trigger_vote_feedback
  - Public can view aggregated insights
  - Only authenticated users can submit feedback
  - Feedback is linked to Try Again votes

  ## Indexes
  - Fast lookups by idea_id for insights panel
  - Efficient category aggregation
*/

CREATE TABLE IF NOT EXISTS trigger_vote_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vote_id uuid REFERENCES trigger_votes(id) ON DELETE CASCADE NOT NULL,
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  feedback_category text NOT NULL CHECK (feedback_category IN (
    'scope',
    'feasibility', 
    'impact',
    'pilot',
    'resources',
    'timeline',
    'other'
  )),
  feedback_text text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE trigger_vote_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view feedback"
  ON trigger_vote_feedback FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can submit feedback"
  ON trigger_vote_feedback FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own feedback"
  ON trigger_vote_feedback FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own feedback"
  ON trigger_vote_feedback FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_trigger_vote_feedback_idea_id ON trigger_vote_feedback(idea_id);
CREATE INDEX IF NOT EXISTS idx_trigger_vote_feedback_category ON trigger_vote_feedback(feedback_category);
CREATE INDEX IF NOT EXISTS idx_trigger_vote_feedback_vote_id ON trigger_vote_feedback(vote_id);
CREATE INDEX IF NOT EXISTS idx_trigger_vote_feedback_user_id ON trigger_vote_feedback(user_id);

CREATE OR REPLACE FUNCTION get_idea_feedback_insights(target_idea_id uuid)
RETURNS TABLE (
  category text,
  count bigint,
  percentage numeric,
  sample_feedback text
) AS $$
DECLARE
  total_feedback bigint;
BEGIN
  SELECT COUNT(*) INTO total_feedback
  FROM trigger_vote_feedback
  WHERE idea_id = target_idea_id;

  IF total_feedback = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT 
    f.feedback_category as category,
    COUNT(*) as count,
    ROUND((COUNT(*)::numeric / total_feedback::numeric) * 100, 1) as percentage,
    (
      SELECT feedback_text 
      FROM trigger_vote_feedback 
      WHERE idea_id = target_idea_id 
        AND feedback_category = f.feedback_category
        AND feedback_text != ''
      ORDER BY created_at DESC 
      LIMIT 1
    ) as sample_feedback
  FROM trigger_vote_feedback f
  WHERE f.idea_id = target_idea_id
  GROUP BY f.feedback_category
  ORDER BY count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
