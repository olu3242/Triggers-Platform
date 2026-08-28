/*
  # Funding Marketplace System

  1. New Tables
    - `investments` - Track funding investments in ideas/triggers
      - `id` (uuid, primary key)
      - `idea_id` (uuid, foreign key to ideas)
      - `investor_id` (uuid, foreign key to auth.users)
      - `amount` (numeric)
      - `currency` (text, default 'USD')
      - `status` (text, default 'pending')
      - `payment_method` (text)
      - `transaction_id` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamptz)
  
  2. Schema Updates
    - Add funding fields to ideas table
      - `funding_goal` (numeric, default 0)
      - `funding_raised` (numeric, default 0)
      - `funding_currency` (text, default 'USD')
      - `funding_deadline` (timestamptz)
      - `is_seeking_funding` (boolean, default false)
  
  3. Security
    - Enable RLS on investments table
    - Investors can view their own investments
    - Public can view total funding raised (aggregated)
    - Only authenticated users can create investments
  
  4. Functions
    - Function to update funding_raised when new investment is made
*/

-- Create investments table
CREATE TABLE IF NOT EXISTS investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  investor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text DEFAULT 'USD' NOT NULL,
  status text DEFAULT 'pending' NOT NULL,
  payment_method text,
  transaction_id text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Investors can view own investments"
  ON investments FOR SELECT
  TO authenticated
  USING (auth.uid() = investor_id);

CREATE POLICY "Authenticated users can create investments"
  ON investments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = investor_id);

CREATE POLICY "Public can view investment totals"
  ON investments FOR SELECT
  TO public
  USING (status = 'completed');

-- Add funding fields to ideas table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'funding_goal'
  ) THEN
    ALTER TABLE ideas ADD COLUMN funding_goal numeric DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'funding_raised'
  ) THEN
    ALTER TABLE ideas ADD COLUMN funding_raised numeric DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'funding_currency'
  ) THEN
    ALTER TABLE ideas ADD COLUMN funding_currency text DEFAULT 'USD';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'funding_deadline'
  ) THEN
    ALTER TABLE ideas ADD COLUMN funding_deadline timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'is_seeking_funding'
  ) THEN
    ALTER TABLE ideas ADD COLUMN is_seeking_funding boolean DEFAULT false;
  END IF;
END $$;

-- Function to update idea funding_raised when investment is completed
CREATE OR REPLACE FUNCTION update_idea_funding()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    UPDATE ideas
    SET funding_raised = funding_raised + NEW.amount
    WHERE id = NEW.idea_id;
    
    -- Log activity
    INSERT INTO activity_feed (type, entity_id, user_id, message, metadata)
    VALUES (
      'funding_received',
      NEW.idea_id,
      NEW.investor_id,
      'Received $' || NEW.amount || ' in funding',
      jsonb_build_object(
        'investment_id', NEW.id,
        'amount', NEW.amount,
        'currency', NEW.currency
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update funding when investment status changes
DROP TRIGGER IF EXISTS investment_completed_trigger ON investments;
CREATE TRIGGER investment_completed_trigger
  AFTER INSERT OR UPDATE OF status ON investments
  FOR EACH ROW
  EXECUTE FUNCTION update_idea_funding();

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_investments_idea_id ON investments(idea_id);
CREATE INDEX IF NOT EXISTS idx_investments_investor_id ON investments(investor_id);
CREATE INDEX IF NOT EXISTS idx_investments_status ON investments(status);
CREATE INDEX IF NOT EXISTS idx_ideas_funding ON ideas(is_seeking_funding, funding_raised, funding_goal);
