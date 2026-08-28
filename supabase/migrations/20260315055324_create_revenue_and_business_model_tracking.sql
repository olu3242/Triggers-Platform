/*
  # Revenue and Business Model Tracking

  1. New Tables
    - credit_purchases: Track vote credit transactions
    - idea_promotions: Track paid idea boosts
    - subscription_plans: Builder workspace tiers
    - user_subscriptions: Active subscriptions
    - investment_transactions: Trigger Fund deals
    - platform_fees: Success fees from funding
    - data_subscriptions: Innovation intelligence access
    - sponsored_challenges: Company-sponsored innovation challenges
    - recruitment_fees: Builder hiring fees

  2. Revenue Streams
    - Vote credits economy
    - Idea promotion/boosting
    - Builder collaboration tools (subscriptions)
    - Investment marketplace (carry fees)
    - Innovation intelligence data
    - Sponsored challenges
    - Recruitment marketplace

  3. Security
    - RLS enabled on all tables
    - Financial data protected
*/

-- Credit Purchases
CREATE TABLE IF NOT EXISTS credit_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  credits_amount integer NOT NULL,
  price_usd decimal(10,2) NOT NULL,
  payment_method text,
  stripe_payment_id text,
  status text DEFAULT 'completed',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_purchases_user_id ON credit_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_purchases_created_at ON credit_purchases(created_at DESC);

-- Idea Promotions
CREATE TABLE IF NOT EXISTS idea_promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  promotion_type text NOT NULL,
  price_usd decimal(10,2) NOT NULL,
  duration_hours integer,
  started_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  status text DEFAULT 'active',
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_idea_promotions_idea_id ON idea_promotions(idea_id);
CREATE INDEX IF NOT EXISTS idx_idea_promotions_status ON idea_promotions(status);

-- Subscription Plans
CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name text NOT NULL UNIQUE,
  description text,
  price_monthly_usd decimal(10,2) NOT NULL,
  features jsonb,
  max_team_members integer,
  created_at timestamptz DEFAULT now()
);

-- User Subscriptions
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  plan_id uuid REFERENCES subscription_plans(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'active',
  stripe_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz DEFAULT now(),
  cancelled_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(status);

-- Investment Transactions
CREATE TABLE IF NOT EXISTS investment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  investor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount_usd decimal(12,2) NOT NULL,
  investment_type text,
  status text DEFAULT 'pending',
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_investment_transactions_idea_id ON investment_transactions(idea_id);
CREATE INDEX IF NOT EXISTS idx_investment_transactions_investor_id ON investment_transactions(investor_id);

-- Platform Fees
CREATE TABLE IF NOT EXISTS platform_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid REFERENCES investment_transactions(id) ON DELETE CASCADE NOT NULL,
  fee_percentage decimal(5,2) NOT NULL,
  fee_amount_usd decimal(12,2) NOT NULL,
  fee_type text DEFAULT 'investment_carry',
  collected_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_fees_collected_at ON platform_fees(collected_at DESC);

-- Data Subscriptions
CREATE TABLE IF NOT EXISTS data_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_name text NOT NULL,
  contact_email text NOT NULL,
  subscription_tier text NOT NULL,
  price_monthly_usd decimal(10,2) NOT NULL,
  access_level text,
  api_key text UNIQUE,
  status text DEFAULT 'active',
  started_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_data_subscriptions_status ON data_subscriptions(status);

-- Sponsored Challenges
CREATE TABLE IF NOT EXISTS sponsored_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  challenge_title text NOT NULL,
  description text,
  sector_id uuid REFERENCES innovation_sectors(id),
  prize_pool_usd decimal(12,2),
  platform_fee_usd decimal(12,2) NOT NULL,
  start_date timestamptz,
  end_date timestamptz,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sponsored_challenges_status ON sponsored_challenges(status);
CREATE INDEX IF NOT EXISTS idx_sponsored_challenges_sector ON sponsored_challenges(sector_id);

-- Recruitment Fees
CREATE TABLE IF NOT EXISTS recruitment_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  builder_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  project_id uuid REFERENCES builder_projects(id) ON DELETE SET NULL,
  hire_type text NOT NULL,
  fee_usd decimal(10,2) NOT NULL,
  status text DEFAULT 'completed',
  hired_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recruitment_fees_builder_id ON recruitment_fees(builder_id);
CREATE INDEX IF NOT EXISTS idx_recruitment_fees_hired_at ON recruitment_fees(hired_at DESC);

-- Revenue Analytics View
CREATE OR REPLACE VIEW revenue_analytics AS
SELECT
  'credit_purchases' as revenue_stream,
  DATE_TRUNC('month', created_at) as month,
  SUM(price_usd) as revenue_usd,
  COUNT(*) as transaction_count
FROM credit_purchases
WHERE status = 'completed'
GROUP BY DATE_TRUNC('month', created_at)

UNION ALL

SELECT
  'idea_promotions' as revenue_stream,
  DATE_TRUNC('month', created_at) as month,
  SUM(price_usd) as revenue_usd,
  COUNT(*) as transaction_count
FROM idea_promotions
WHERE status IN ('active', 'completed')
GROUP BY DATE_TRUNC('month', created_at)

UNION ALL

SELECT
  'platform_fees' as revenue_stream,
  DATE_TRUNC('month', collected_at) as month,
  SUM(fee_amount_usd) as revenue_usd,
  COUNT(*) as transaction_count
FROM platform_fees
GROUP BY DATE_TRUNC('month', collected_at)

UNION ALL

SELECT
  'sponsored_challenges' as revenue_stream,
  DATE_TRUNC('month', created_at) as month,
  SUM(platform_fee_usd) as revenue_usd,
  COUNT(*) as transaction_count
FROM sponsored_challenges
GROUP BY DATE_TRUNC('month', created_at)

UNION ALL

SELECT
  'recruitment_fees' as revenue_stream,
  DATE_TRUNC('month', hired_at) as month,
  SUM(fee_usd) as revenue_usd,
  COUNT(*) as transaction_count
FROM recruitment_fees
WHERE status = 'completed'
GROUP BY DATE_TRUNC('month', hired_at);

-- Insert default subscription plans
INSERT INTO subscription_plans (plan_name, description, price_monthly_usd, features, max_team_members) VALUES
  (
    'Free',
    'Basic access to Trigger Arena',
    0.00,
    '{"project_limit": 1, "ai_requests": 5, "collaboration": false}'::jsonb,
    1
  ),
  (
    'Pro Builder',
    'Advanced tools for serious builders',
    15.00,
    '{"project_limit": 5, "ai_requests": 50, "collaboration": true, "priority_support": true}'::jsonb,
    3
  ),
  (
    'Startup Team',
    'Full platform access for growing teams',
    49.00,
    '{"project_limit": 999, "ai_requests": 999, "collaboration": true, "priority_support": true, "custom_branding": true}'::jsonb,
    10
  )
ON CONFLICT (plan_name) DO NOTHING;

-- RLS Policies
ALTER TABLE credit_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsored_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruitment_fees ENABLE ROW LEVEL SECURITY;

-- Credit Purchases Policies
CREATE POLICY "Users can view own purchases"
  ON credit_purchases FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create purchases"
  ON credit_purchases FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Idea Promotions Policies
CREATE POLICY "Users can view own promotions"
  ON idea_promotions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create promotions"
  ON idea_promotions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Subscription Plans Policies
CREATE POLICY "Anyone can view plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (true);

-- User Subscriptions Policies
CREATE POLICY "Users can view own subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create subscriptions"
  ON user_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Investment Transactions Policies
CREATE POLICY "Users can view own investments"
  ON investment_transactions FOR SELECT
  TO authenticated
  USING (investor_id = (SELECT auth.uid()));

CREATE POLICY "Anyone can view public challenges"
  ON sponsored_challenges FOR SELECT
  TO authenticated
  USING (status = 'active');
