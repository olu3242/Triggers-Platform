/*
  # Growth Engine and Analytics System

  1. New Tables
    - innovation_sectors: Innovation categories
    - sector_metrics: Real-time sector analytics
    - sector_index: Trigger Index scores
    - sector_followers: Users following sectors
    - user_achievements: Gamification achievements
    - reputation_levels: Reputation tier definitions
    - weekly_digests: Email digest tracking
    - social_shares: Track idea sharing
    - builder_skills: Builder skill profiles
    - investor_interests: Investor sector interests
    - referral_codes: Enhanced referral tracking

  2. Features
    - Sector-based analytics and Trigger Index
    - Enhanced referral system with codes
    - Gamification and achievement tracking
    - Growth engine automation support
    - Builder recruitment matching
    - Investor alert system

  3. Security
    - RLS enabled on all tables
*/

-- Innovation Sectors
CREATE TABLE IF NOT EXISTS innovation_sectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  icon text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_innovation_sectors_name ON innovation_sectors(name);

-- Sector Metrics
CREATE TABLE IF NOT EXISTS sector_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_id uuid REFERENCES innovation_sectors(id) ON DELETE CASCADE NOT NULL UNIQUE,
  total_conviction decimal(12,2) DEFAULT 0,
  credits_spent integer DEFAULT 0,
  double_triggers integer DEFAULT 0,
  builder_interest integer DEFAULT 0,
  idea_count integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sector_metrics_sector_id ON sector_metrics(sector_id);

-- Sector Index (Trigger Index)
CREATE TABLE IF NOT EXISTS sector_index (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_id uuid REFERENCES innovation_sectors(id) ON DELETE CASCADE NOT NULL UNIQUE,
  index_score decimal(12,2) DEFAULT 0,
  rank integer,
  change_percentage decimal(5,2) DEFAULT 0,
  last_updated timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sector_index_sector_id ON sector_index(sector_id);
CREATE INDEX IF NOT EXISTS idx_sector_index_score ON sector_index(index_score DESC);

-- Sector Followers
CREATE TABLE IF NOT EXISTS sector_followers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  sector_id uuid REFERENCES innovation_sectors(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, sector_id)
);

CREATE INDEX IF NOT EXISTS idx_sector_followers_user_id ON sector_followers(user_id);
CREATE INDEX IF NOT EXISTS idx_sector_followers_sector_id ON sector_followers(sector_id);

-- Referral Codes (Enhanced)
CREATE TABLE IF NOT EXISTS referral_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  code text NOT NULL UNIQUE,
  uses_count integer DEFAULT 0,
  credits_earned integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_referral_codes_user_id ON referral_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_codes_code ON referral_codes(code);

-- User Achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  achievement_type text NOT NULL,
  achievement_name text NOT NULL,
  description text,
  points_awarded integer DEFAULT 0,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_type ON user_achievements(achievement_type);

-- Reputation Levels
CREATE TABLE IF NOT EXISTS reputation_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level_name text NOT NULL UNIQUE,
  min_points integer NOT NULL,
  max_points integer,
  multiplier decimal(3,2) DEFAULT 1.0,
  badge_icon text,
  created_at timestamptz DEFAULT now()
);

-- Weekly Digests
CREATE TABLE IF NOT EXISTS weekly_digests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  week_start date NOT NULL,
  sent_at timestamptz,
  top_ideas jsonb,
  sector_trends jsonb,
  double_triggers_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekly_digests_user_id ON weekly_digests(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_digests_week ON weekly_digests(week_start DESC);

-- Social Shares
CREATE TABLE IF NOT EXISTS social_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  platform text NOT NULL,
  share_url text,
  clicks integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_social_shares_user_id ON social_shares(user_id);
CREATE INDEX IF NOT EXISTS idx_social_shares_idea_id ON social_shares(idea_id);

-- Builder Skills
CREATE TABLE IF NOT EXISTS builder_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  skill_name text NOT NULL,
  skill_level text DEFAULT 'intermediate',
  years_experience integer,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_builder_skills_user_id ON builder_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_builder_skills_skill ON builder_skills(skill_name);

-- Investor Interests
CREATE TABLE IF NOT EXISTS investor_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  sector_id uuid REFERENCES innovation_sectors(id) ON DELETE CASCADE NOT NULL,
  min_conviction_score decimal(10,2) DEFAULT 1000,
  investment_range_min integer,
  investment_range_max integer,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, sector_id)
);

CREATE INDEX IF NOT EXISTS idx_investor_interests_user_id ON investor_interests(user_id);
CREATE INDEX IF NOT EXISTS idx_investor_interests_sector_id ON investor_interests(sector_id);

-- Add sector_id to ideas if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'sector_id'
  ) THEN
    ALTER TABLE ideas ADD COLUMN sector_id uuid REFERENCES innovation_sectors(id);
    CREATE INDEX idx_ideas_sector_id ON ideas(sector_id);
  END IF;
END $$;

-- Insert default reputation levels
INSERT INTO reputation_levels (level_name, min_points, max_points, multiplier, badge_icon) VALUES
  ('Explorer', 0, 99, 1.0, '🔍'),
  ('Builder', 100, 499, 1.1, '🔨'),
  ('Innovator', 500, 999, 1.25, '💡'),
  ('Visionary', 1000, 4999, 1.5, '🚀'),
  ('Titan', 5000, NULL, 2.0, '👑')
ON CONFLICT (level_name) DO NOTHING;

-- Insert default innovation sectors
INSERT INTO innovation_sectors (name, description, icon) VALUES
  ('AI & Machine Learning', 'Artificial intelligence and ML innovations', '🤖'),
  ('Climate Tech', 'Climate and environmental solutions', '🌍'),
  ('Health Tech', 'Healthcare and medical innovations', '🏥'),
  ('Fintech', 'Financial technology and services', '💰'),
  ('Education Tech', 'Educational technology and learning', '📚'),
  ('Agriculture Tech', 'Agricultural and farming innovations', '🌾'),
  ('Space Tech', 'Space exploration and technology', '🚀'),
  ('Clean Energy', 'Renewable energy solutions', '⚡')
ON CONFLICT (name) DO NOTHING;

-- RLS Policies
ALTER TABLE innovation_sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sector_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE sector_index ENABLE ROW LEVEL SECURITY;
ALTER TABLE sector_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE reputation_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_digests ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE builder_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_interests ENABLE ROW LEVEL SECURITY;

-- Innovation Sectors Policies
CREATE POLICY "Anyone can view sectors"
  ON innovation_sectors FOR SELECT
  TO authenticated
  USING (true);

-- Sector Metrics Policies
CREATE POLICY "Anyone can view sector metrics"
  ON sector_metrics FOR SELECT
  TO authenticated
  USING (true);

-- Sector Index Policies
CREATE POLICY "Anyone can view sector index"
  ON sector_index FOR SELECT
  TO authenticated
  USING (true);

-- Sector Followers Policies
CREATE POLICY "Users can view own follows"
  ON sector_followers FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can follow sectors"
  ON sector_followers FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can unfollow sectors"
  ON sector_followers FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Referral Codes Policies
CREATE POLICY "Users can view own referral codes"
  ON referral_codes FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create referral codes"
  ON referral_codes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- User Achievements Policies
CREATE POLICY "Users can view own achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Reputation Levels Policies
CREATE POLICY "Anyone can view reputation levels"
  ON reputation_levels FOR SELECT
  TO authenticated
  USING (true);

-- Weekly Digests Policies
CREATE POLICY "Users can view own digests"
  ON weekly_digests FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Social Shares Policies
CREATE POLICY "Users can view own shares"
  ON social_shares FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create shares"
  ON social_shares FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Builder Skills Policies
CREATE POLICY "Anyone can view builder skills"
  ON builder_skills FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage own skills"
  ON builder_skills FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Investor Interests Policies
CREATE POLICY "Users can view own interests"
  ON investor_interests FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can manage own interests"
  ON investor_interests FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()));
