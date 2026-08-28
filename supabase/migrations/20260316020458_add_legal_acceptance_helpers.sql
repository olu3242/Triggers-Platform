/*
  # Add Legal Acceptance Helper Functions and Indexes

  1. Performance Improvements
    - Add index on legal_policy_acknowledgements for faster lookups by user_id
    - Add composite index for checking specific policies

  2. Helper Functions
    - `check_user_legal_acceptance` - Check if user has accepted all required policies
    - `get_missing_policies` - Get list of policies user hasn't accepted

  3. Important Notes
    - Improves performance of legal compliance checks
    - Makes it easier to verify user acceptance status
    - Supports authentication flow enforcement
*/

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_legal_policy_acknowledgements_user_id 
  ON legal_policy_acknowledgements(user_id);

CREATE INDEX IF NOT EXISTS idx_legal_policy_acknowledgements_user_policy 
  ON legal_policy_acknowledgements(user_id, policy_key, accepted);

-- Function to check if user has accepted all required policies
CREATE OR REPLACE FUNCTION check_user_legal_acceptance(
  p_user_id uuid,
  p_required_policies text[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_accepted_count integer;
BEGIN
  SELECT COUNT(DISTINCT policy_key)
  INTO v_accepted_count
  FROM legal_policy_acknowledgements
  WHERE user_id = p_user_id
    AND policy_key = ANY(p_required_policies)
    AND accepted = true;

  RETURN v_accepted_count = array_length(p_required_policies, 1);
END;
$$;

-- Function to get missing policies for a user
CREATE OR REPLACE FUNCTION get_missing_policies(
  p_user_id uuid,
  p_required_policies text[]
)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_accepted_policies text[];
  v_missing_policies text[];
BEGIN
  SELECT ARRAY_AGG(DISTINCT policy_key)
  INTO v_accepted_policies
  FROM legal_policy_acknowledgements
  WHERE user_id = p_user_id
    AND policy_key = ANY(p_required_policies)
    AND accepted = true;

  IF v_accepted_policies IS NULL THEN
    RETURN p_required_policies;
  END IF;

  SELECT ARRAY_AGG(policy)
  INTO v_missing_policies
  FROM UNNEST(p_required_policies) AS policy
  WHERE policy != ALL(COALESCE(v_accepted_policies, ARRAY[]::text[]));

  RETURN COALESCE(v_missing_policies, ARRAY[]::text[]);
END;
$$;
