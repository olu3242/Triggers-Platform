/*
  # TRIGGERS Innovation Platform Schema

  ## Overview
  Complete database schema for the TRIGGERS civic innovation platform that enables
  idea submission, AI-powered impact scoring, voting, trigger activation, squad
  formation, discussions, notifications, and reputation tracking.

  ## New Tables

  ### users
  - `id` (uuid, primary key) - User identifier (links to auth.users)
  - `email` (text, unique) - User email
  - `name` (text) - User display name
  - `skills` (text[]) - Array of user skills
  - `reputation` (integer) - User reputation score
  - `role` (text) - User role (builder, advocate, expert, etc.)
  - `status` (text) - Account status
  - `created_at` (timestamptz) - Account creation date

  ### ideas
  - `id` (uuid, primary key) - Idea identifier
  - `title` (text) - Idea title
  - `description` (text) - Detailed description
  - `category` (text) - Idea category
  - `submitted_by` (uuid, foreign key) - User who submitted
  - `votes` (integer) - Total vote count
  - `impact_score` (integer) - AI-calculated impact score (0-100)
  - `impact_summary` (text) - AI-generated summary
  - `status` (text) - Idea status (submitted, triggered, etc.)
  - `created_at` (timestamptz) - Submission date

  ### votes
  - `id` (uuid, primary key) - Vote identifier
  - `idea_id` (uuid, foreign key) - Voted idea
  - `user_id` (uuid, foreign key) - User who voted
  - `created_at` (timestamptz) - Vote timestamp

  ### innovation_triggers
  - `id` (uuid, primary key) - Trigger identifier
  - `idea_id` (uuid, foreign key) - Source idea
  - `title` (text) - Trigger title
  - `description` (text) - Trigger description
  - `stage` (text) - Current stage (validation, building, scaling)
  - `funding_goal` (numeric) - Funding target
  - `funding_raised` (numeric) - Amount raised
  - `created_at` (timestamptz) - Activation date

  ### squads
  - `id` (uuid, primary key) - Squad membership identifier
  - `trigger_id` (uuid, foreign key) - Associated trigger
  - `user_id` (uuid, foreign key) - Squad member
  - `role` (text) - Member role
  - `joined_at` (timestamptz) - Join timestamp

  ### discussions
  - `id` (uuid, primary key) - Discussion message identifier
  - `trigger_id` (uuid, foreign key) - Associated trigger
  - `user_id` (uuid, foreign key) - Message author
  - `message` (text) - Message content
  - `created_at` (timestamptz) - Message timestamp

  ### notifications
  - `id` (uuid, primary key) - Notification identifier
  - `user_id` (uuid, foreign key) - Recipient
  - `message` (text) - Notification content
  - `read` (boolean) - Read status
  - `created_at` (timestamptz) - Notification timestamp

  ### leaderboard
  - `id` (uuid, primary key) - Leaderboard entry identifier
  - `user_id` (uuid, foreign key) - User
  - `reputation` (integer) - Reputation score
  - `rank` (integer) - Current rank

  ### activity_feed
  - `id` (uuid, primary key) - Activity identifier
  - `type` (text) - Activity type
  - `entity_id` (uuid) - Related entity ID
  - `message` (text) - Activity message
  - `created_at` (timestamptz) - Activity timestamp

  ### tokens
  - `id` (uuid, primary key) - Token reward identifier
  - `user_id` (uuid, foreign key) - Recipient
  - `amount` (integer) - Token amount
  - `reason` (text) - Reward reason
  - `created_at` (timestamptz) - Reward timestamp

  ## Security
  - Enable RLS on all tables
  - Users can manage their own profiles
  - Ideas are publicly readable but only editable by creators
  - Voting is authenticated and limited to one vote per user per idea
  - Trigger discussions are public
  - Notifications are private to recipients
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  email text UNIQUE,
  name text,
  skills text[] DEFAULT '{}',
  reputation integer DEFAULT 0,
  role text DEFAULT 'builder',
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Create ideas table
CREATE TABLE IF NOT EXISTS ideas (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text NOT NULL,
  category text,
  submitted_by uuid REFERENCES users(id) ON DELETE SET NULL,
  votes integer DEFAULT 0,
  impact_score integer DEFAULT 0,
  impact_summary text,
  status text DEFAULT 'submitted',
  created_at timestamptz DEFAULT now()
);

-- Create votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(idea_id, user_id)
);

-- Create innovation_triggers table
CREATE TABLE IF NOT EXISTS innovation_triggers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  idea_id uuid REFERENCES ideas(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  stage text DEFAULT 'validation',
  funding_goal numeric DEFAULT 0,
  funding_raised numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create squads table
CREATE TABLE IF NOT EXISTS squads (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role text,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(trigger_id, user_id)
);

-- Create discussions table
CREATE TABLE IF NOT EXISTS discussions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create leaderboard table
CREATE TABLE IF NOT EXISTS leaderboard (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  reputation integer DEFAULT 0,
  rank integer
);

-- Create activity_feed table
CREATE TABLE IF NOT EXISTS activity_feed (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  type text NOT NULL,
  entity_id uuid,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create tokens table
CREATE TABLE IF NOT EXISTS tokens (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  amount integer DEFAULT 0,
  reason text,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE innovation_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;

-- Users table policies
CREATE POLICY "Users can view profiles"
  ON users FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Ideas table policies
CREATE POLICY "Anyone can view ideas"
  ON ideas FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can submit ideas"
  ON ideas FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = submitted_by);

CREATE POLICY "Users can edit own ideas"
  ON ideas FOR UPDATE
  TO authenticated
  USING (auth.uid() = submitted_by)
  WITH CHECK (auth.uid() = submitted_by);

-- Votes table policies
CREATE POLICY "Anyone can view votes"
  ON votes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can vote"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own votes"
  ON votes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Innovation triggers table policies
CREATE POLICY "Anyone can view triggers"
  ON innovation_triggers FOR SELECT
  USING (true);

CREATE POLICY "System can create triggers"
  ON innovation_triggers FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "System can update triggers"
  ON innovation_triggers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Squads table policies
CREATE POLICY "Anyone can view squads"
  ON squads FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can join squads"
  ON squads FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave squads"
  ON squads FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Discussions table policies
CREATE POLICY "Anyone can view discussions"
  ON discussions FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can post discussions"
  ON discussions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Notifications table policies
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Leaderboard table policies
CREATE POLICY "Anyone can view leaderboard"
  ON leaderboard FOR SELECT
  USING (true);

CREATE POLICY "System can manage leaderboard"
  ON leaderboard FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Activity feed table policies
CREATE POLICY "Anyone can view activity feed"
  ON activity_feed FOR SELECT
  USING (true);

CREATE POLICY "System can create activity"
  ON activity_feed FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Tokens table policies
CREATE POLICY "Users can view own tokens"
  ON tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can award tokens"
  ON tokens FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ideas_votes ON ideas(votes DESC);
CREATE INDEX IF NOT EXISTS idx_ideas_status ON ideas(status);
CREATE INDEX IF NOT EXISTS idx_ideas_submitted_by ON ideas(submitted_by);
CREATE INDEX IF NOT EXISTS idx_votes_idea_id ON votes(idea_id);
CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes(user_id);
CREATE INDEX IF NOT EXISTS idx_innovation_triggers_stage ON innovation_triggers(stage);
CREATE INDEX IF NOT EXISTS idx_innovation_triggers_idea_id ON innovation_triggers(idea_id);
CREATE INDEX IF NOT EXISTS idx_squads_trigger_id ON squads(trigger_id);
CREATE INDEX IF NOT EXISTS idx_squads_user_id ON squads(user_id);
CREATE INDEX IF NOT EXISTS idx_discussions_trigger_id ON discussions(trigger_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_reputation ON leaderboard(reputation DESC);
CREATE INDEX IF NOT EXISTS idx_activity_feed_created_at ON activity_feed(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tokens_user_id ON tokens(user_id);

-- Function to automatically activate triggers
CREATE OR REPLACE FUNCTION activate_trigger()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.votes >= 20 AND NEW.impact_score >= 70 AND NEW.status = 'submitted' THEN
    INSERT INTO innovation_triggers (idea_id, title, description, stage)
    VALUES (NEW.id, NEW.title, NEW.description, 'validation');

    UPDATE ideas
    SET status = 'triggered'
    WHERE id = NEW.id;

    INSERT INTO activity_feed (type, entity_id, message)
    VALUES ('trigger_activated', NEW.id, 'New trigger activated: ' || NEW.title);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic activation
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'idea_trigger_activation'
  ) THEN
    CREATE TRIGGER idea_trigger_activation
      AFTER UPDATE ON ideas
      FOR EACH ROW
      EXECUTE FUNCTION activate_trigger();
  END IF;
END $$;

-- Function to update vote counts
CREATE OR REPLACE FUNCTION update_vote_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE ideas
    SET votes = votes + 1
    WHERE id = NEW.idea_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE ideas
    SET votes = votes - 1
    WHERE id = OLD.idea_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for vote counting
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'vote_count_update'
  ) THEN
    CREATE TRIGGER vote_count_update
      AFTER INSERT OR DELETE ON votes
      FOR EACH ROW
      EXECUTE FUNCTION update_vote_count();
  END IF;
END $$;

-- Function to sync user reputation to leaderboard
CREATE OR REPLACE FUNCTION sync_leaderboard()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO leaderboard (user_id, reputation)
  VALUES (NEW.id, NEW.reputation)
  ON CONFLICT (user_id)
  DO UPDATE SET reputation = NEW.reputation;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for leaderboard sync
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'leaderboard_sync'
  ) THEN
    CREATE TRIGGER leaderboard_sync
      AFTER INSERT OR UPDATE OF reputation ON users
      FOR EACH ROW
      EXECUTE FUNCTION sync_leaderboard();
  END IF;
END $$;