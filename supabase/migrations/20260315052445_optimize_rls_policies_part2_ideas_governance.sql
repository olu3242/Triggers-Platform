/*
  # Optimize RLS Policies - Part 2: Ideas & Governance

  1. Tables Updated
    - university_chapters, investments, ideas
    - governance_proposals, governance_votes
    - trigger_vote_feedback, trigger_votes
    - platform_health_checks, platform_health_issues
*/

-- University Chapters Policies
DROP POLICY IF EXISTS "Chapter leaders can update chapters" ON university_chapters;
CREATE POLICY "Chapter leaders can update chapters"
  ON university_chapters FOR UPDATE
  TO authenticated
  USING (leader_id = (SELECT auth.uid()));

-- Investments Policies
DROP POLICY IF EXISTS "Authenticated users can create investments" ON investments;
CREATE POLICY "Authenticated users can create investments"
  ON investments FOR INSERT
  TO authenticated
  WITH CHECK (investor_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Investors can view own investments" ON investments;
CREATE POLICY "Investors can view own investments"
  ON investments FOR SELECT
  TO authenticated
  USING (investor_id = (SELECT auth.uid()));

-- Ideas Policies
DROP POLICY IF EXISTS "Authenticated users can submit ideas" ON ideas;
CREATE POLICY "Authenticated users can submit ideas"
  ON ideas FOR INSERT
  TO authenticated
  WITH CHECK (submitted_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can edit own ideas" ON ideas;
CREATE POLICY "Users can edit own ideas"
  ON ideas FOR UPDATE
  TO authenticated
  USING (submitted_by = (SELECT auth.uid()));

-- Governance Proposals Policies
DROP POLICY IF EXISTS "Authenticated users can create proposals" ON governance_proposals;
CREATE POLICY "Authenticated users can create proposals"
  ON governance_proposals FOR INSERT
  TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Creators can update own proposals" ON governance_proposals;
CREATE POLICY "Creators can update own proposals"
  ON governance_proposals FOR UPDATE
  TO authenticated
  USING (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Public can view open proposals" ON governance_proposals;
CREATE POLICY "Public can view open proposals"
  ON governance_proposals FOR SELECT
  TO authenticated
  USING (status IN ('draft', 'active', 'passed', 'rejected'));

-- Governance Votes Policies
DROP POLICY IF EXISTS "Authenticated users can vote" ON governance_votes;
CREATE POLICY "Authenticated users can vote"
  ON governance_votes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update own votes" ON governance_votes;
CREATE POLICY "Users can update own votes"
  ON governance_votes FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Trigger Vote Feedback Policies
DROP POLICY IF EXISTS "Authenticated users can submit feedback" ON trigger_vote_feedback;
CREATE POLICY "Authenticated users can submit feedback"
  ON trigger_vote_feedback FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update own feedback" ON trigger_vote_feedback;
CREATE POLICY "Users can update own feedback"
  ON trigger_vote_feedback FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can delete own feedback" ON trigger_vote_feedback;
CREATE POLICY "Users can delete own feedback"
  ON trigger_vote_feedback FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Trigger Votes Policies
DROP POLICY IF EXISTS "Authenticated users can vote" ON trigger_votes;
CREATE POLICY "Authenticated users can vote"
  ON trigger_votes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update own votes" ON trigger_votes;
CREATE POLICY "Users can update own votes"
  ON trigger_votes FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can delete own votes" ON trigger_votes;
CREATE POLICY "Users can delete own votes"
  ON trigger_votes FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Platform Health Checks Policies
DROP POLICY IF EXISTS "Only admins can view health checks" ON platform_health_checks;
CREATE POLICY "Only admins can view health checks"
  ON platform_health_checks FOR SELECT
  TO authenticated
  USING (is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "Only admins can insert health checks" ON platform_health_checks;
CREATE POLICY "Only admins can insert health checks"
  ON platform_health_checks FOR INSERT
  TO authenticated
  WITH CHECK (is_admin((SELECT auth.uid())));

-- Platform Health Issues Policies
DROP POLICY IF EXISTS "Only admins can view health issues" ON platform_health_issues;
CREATE POLICY "Only admins can view health issues"
  ON platform_health_issues FOR SELECT
  TO authenticated
  USING (is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "Only admins can insert health issues" ON platform_health_issues;
CREATE POLICY "Only admins can insert health issues"
  ON platform_health_issues FOR INSERT
  TO authenticated
  WITH CHECK (is_admin((SELECT auth.uid())));
