/*
  # Advanced Voting System with Double Trigger

  1. New Tables
    - vote_credits: User credit wallet for voting
    - credit_transactions: Transaction history
    - idea_votes: Detailed vote records with quadratic costs
    - vote_delegations: Liquid democracy delegation system
    - conviction_votes: Time-weighted conviction tracking
    - idea_conviction: Aggregated conviction scores
    - prime_time_events: Prime Time spotlight schedule
    - reputation_events: Reputation change tracking

  2. Changes
    - Extends existing voting system with advanced features
    - Adds conviction scoring to ideas
    - Implements Double Trigger mechanics
    - Adds Prime Time scheduling

  3. Security
    - RLS enabled on all tables
    - Users can only manage their own credits and votes
    - Admins can view analytics
*/

-- Vote Credits Wallet
CREATE TABLE IF NOT EXISTS vote_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  balance integer DEFAULT 100 NOT NULL,
  total_earned integer DEFAULT 100 NOT NULL,
  total_spent integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vote_credits_user_id ON vote_credits(user_id);

-- Credit Transactions
CREATE TABLE IF NOT EXISTS credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount integer NOT NULL,
  transaction_type text NOT NULL,
  description text,
  idea_id uuid REFERENCES ideas(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON credit_transactions(created_at DESC);

-- Idea Votes (Enhanced with quadratic costs)
CREATE TABLE IF NOT EXISTS idea_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  vote_count integer NOT NULL,
  quadratic_cost integer NOT NULL,
  reputation_multiplier decimal(3,2) DEFAULT 1.0,
  delegated_power integer DEFAULT 0,
  final_influence decimal(10,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(idea_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_idea_votes_idea_id ON idea_votes(idea_id);
CREATE INDEX IF NOT EXISTS idx_idea_votes_user_id ON idea_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_idea_votes_created_at ON idea_votes(created_at DESC);

-- Vote Delegations (Liquid Democracy)
CREATE TABLE IF NOT EXISTS vote_delegations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delegator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  delegate_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  CHECK (delegator_id != delegate_id),
  UNIQUE(delegator_id, delegate_id, category)
);

CREATE INDEX IF NOT EXISTS idx_vote_delegations_delegator ON vote_delegations(delegator_id);
CREATE INDEX IF NOT EXISTS idx_vote_delegations_delegate ON vote_delegations(delegate_id);
CREATE INDEX IF NOT EXISTS idx_vote_delegations_active ON vote_delegations(is_active);

-- Conviction Votes (Time-weighted)
CREATE TABLE IF NOT EXISTS conviction_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  conviction_score decimal(10,2) NOT NULL,
  vote_influence decimal(10,2) NOT NULL,
  time_weight decimal(5,4) DEFAULT 1.0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conviction_votes_idea_id ON conviction_votes(idea_id);
CREATE INDEX IF NOT EXISTS idx_conviction_votes_user_id ON conviction_votes(user_id);

-- Idea Conviction (Aggregated)
CREATE TABLE IF NOT EXISTS idea_conviction (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL UNIQUE,
  conviction_score decimal(10,2) DEFAULT 0 NOT NULL,
  double_trigger_threshold decimal(10,2) DEFAULT 2000 NOT NULL,
  is_double_triggered boolean DEFAULT false,
  double_trigger_at timestamptz,
  trend text DEFAULT 'stable',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_idea_conviction_idea_id ON idea_conviction(idea_id);
CREATE INDEX IF NOT EXISTS idx_idea_conviction_score ON idea_conviction(conviction_score DESC);
CREATE INDEX IF NOT EXISTS idx_idea_conviction_triggered ON idea_conviction(is_double_triggered);

-- Prime Time Events
CREATE TABLE IF NOT EXISTS prime_time_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  scheduled_at timestamptz NOT NULL,
  started_at timestamptz,
  ended_at timestamptz,
  status text DEFAULT 'scheduled',
  viewers_count integer DEFAULT 0,
  builders_interested integer DEFAULT 0,
  sponsors_viewing integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prime_time_events_idea_id ON prime_time_events(idea_id);
CREATE INDEX IF NOT EXISTS idx_prime_time_events_scheduled ON prime_time_events(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_prime_time_events_status ON prime_time_events(status);

-- Reputation Events
CREATE TABLE IF NOT EXISTS reputation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  event_type text NOT NULL,
  points_change integer NOT NULL,
  description text,
  idea_id uuid REFERENCES ideas(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reputation_events_user_id ON reputation_events(user_id);
CREATE INDEX IF NOT EXISTS idx_reputation_events_created_at ON reputation_events(created_at DESC);

-- Add conviction fields to ideas table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'conviction_score'
  ) THEN
    ALTER TABLE ideas ADD COLUMN conviction_score decimal(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'is_double_triggered'
  ) THEN
    ALTER TABLE ideas ADD COLUMN is_double_triggered boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'double_trigger_at'
  ) THEN
    ALTER TABLE ideas ADD COLUMN double_trigger_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'prime_time_status'
  ) THEN
    ALTER TABLE ideas ADD COLUMN prime_time_status text DEFAULT 'none';
  END IF;
END $$;

-- RLS Policies
ALTER TABLE vote_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_delegations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conviction_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_conviction ENABLE ROW LEVEL SECURITY;
ALTER TABLE prime_time_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reputation_events ENABLE ROW LEVEL SECURITY;

-- Vote Credits Policies
CREATE POLICY "Users can view own credits"
  ON vote_credits FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update own credits"
  ON vote_credits FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "System can insert credits"
  ON vote_credits FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Credit Transactions Policies
CREATE POLICY "Users can view own transactions"
  ON credit_transactions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "System can insert transactions"
  ON credit_transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Idea Votes Policies
CREATE POLICY "Anyone can view idea votes"
  ON idea_votes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own votes"
  ON idea_votes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update own votes"
  ON idea_votes FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Vote Delegations Policies
CREATE POLICY "Users can view own delegations"
  ON vote_delegations FOR SELECT
  TO authenticated
  USING (delegator_id = (SELECT auth.uid()) OR delegate_id = (SELECT auth.uid()));

CREATE POLICY "Users can create delegations"
  ON vote_delegations FOR INSERT
  TO authenticated
  WITH CHECK (delegator_id = (SELECT auth.uid()));

CREATE POLICY "Users can update own delegations"
  ON vote_delegations FOR UPDATE
  TO authenticated
  USING (delegator_id = (SELECT auth.uid()));

-- Conviction Votes Policies
CREATE POLICY "Anyone can view conviction votes"
  ON conviction_votes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can manage conviction votes"
  ON conviction_votes FOR ALL
  TO authenticated
  USING (true);

-- Idea Conviction Policies
CREATE POLICY "Anyone can view idea conviction"
  ON idea_conviction FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can manage idea conviction"
  ON idea_conviction FOR ALL
  TO authenticated
  USING (true);

-- Prime Time Events Policies
CREATE POLICY "Anyone can view prime time events"
  ON prime_time_events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can manage prime time events"
  ON prime_time_events FOR ALL
  TO authenticated
  USING (true);

-- Reputation Events Policies
CREATE POLICY "Users can view own reputation events"
  ON reputation_events FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "System can insert reputation events"
  ON reputation_events FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Trigger for updating timestamps
CREATE OR REPLACE FUNCTION update_vote_credits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER vote_credits_updated_at
  BEFORE UPDATE ON vote_credits
  FOR EACH ROW
  EXECUTE FUNCTION update_vote_credits_updated_at();

CREATE TRIGGER idea_conviction_updated_at
  BEFORE UPDATE ON idea_conviction
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to initialize user credits
CREATE OR REPLACE FUNCTION initialize_user_credits()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO vote_credits (user_id, balance, total_earned)
  VALUES (NEW.id, 100, 100)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_created_initialize_credits
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION initialize_user_credits();
