/*
  # Optimize RLS Policies - Part 1: Core Tables

  1. Performance Optimization
    - Wraps auth.uid() calls in SELECT statements
    - Prevents re-evaluation for each row
    - Improves query performance at scale

  2. Tables Updated
    - user_roles, admin_activity_log
    - votes, squads, discussions
    - notifications, tokens, users
    - referrals, invites

  3. Security
    - No change to security model
*/

-- User Roles Policies
DROP POLICY IF EXISTS "Admins can view all roles" ON user_roles;
CREATE POLICY "Admins can view all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "Users can view own roles" ON user_roles;
CREATE POLICY "Users can view own roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins can grant roles" ON user_roles;
CREATE POLICY "Admins can grant roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "Admins can revoke roles" ON user_roles;
CREATE POLICY "Admins can revoke roles"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (is_admin((SELECT auth.uid())));

-- Admin Activity Log Policies
DROP POLICY IF EXISTS "Admins can view all activity logs" ON admin_activity_log;
CREATE POLICY "Admins can view all activity logs"
  ON admin_activity_log FOR SELECT
  TO authenticated
  USING (is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "Admins can insert activity logs" ON admin_activity_log;
CREATE POLICY "Admins can insert activity logs"
  ON admin_activity_log FOR INSERT
  TO authenticated
  WITH CHECK (is_admin((SELECT auth.uid())));

-- Votes Policies
DROP POLICY IF EXISTS "Authenticated users can vote" ON votes;
CREATE POLICY "Authenticated users can vote"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can delete own votes" ON votes;
CREATE POLICY "Users can delete own votes"
  ON votes FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Squads Policies
DROP POLICY IF EXISTS "Authenticated users can join squads" ON squads;
CREATE POLICY "Authenticated users can join squads"
  ON squads FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can leave squads" ON squads;
CREATE POLICY "Users can leave squads"
  ON squads FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Discussions Policies
DROP POLICY IF EXISTS "Authenticated users can post discussions" ON discussions;
CREATE POLICY "Authenticated users can post discussions"
  ON discussions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Notifications Policies
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Tokens Policies
DROP POLICY IF EXISTS "Users can view own tokens" ON tokens;
CREATE POLICY "Users can view own tokens"
  ON tokens FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Users Policies
DROP POLICY IF EXISTS "Users can insert their profile" ON users;
CREATE POLICY "Users can insert their profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()));

-- Referrals Policies
DROP POLICY IF EXISTS "Users can create referrals" ON referrals;
CREATE POLICY "Users can create referrals"
  ON referrals FOR INSERT
  TO authenticated
  WITH CHECK (referrer_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view own referrals" ON referrals;
CREATE POLICY "Users can view own referrals"
  ON referrals FOR SELECT
  TO authenticated
  USING (referrer_id = (SELECT auth.uid()) OR referred_user = (SELECT auth.uid()));

-- Invites Policies
DROP POLICY IF EXISTS "Users can create invites" ON invites;
CREATE POLICY "Users can create invites"
  ON invites FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view own invites" ON invites;
CREATE POLICY "Users can view own invites"
  ON invites FOR SELECT
  TO authenticated
  USING (sender_id = (SELECT auth.uid()) OR recipient_email IN (
    SELECT email FROM auth.users WHERE id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS "Users can update own invites" ON invites;
CREATE POLICY "Users can update own invites"
  ON invites FOR UPDATE
  TO authenticated
  USING (sender_id = (SELECT auth.uid()));
