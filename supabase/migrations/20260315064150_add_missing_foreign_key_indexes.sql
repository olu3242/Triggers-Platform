/*
  # Add Missing Foreign Key Indexes

  This migration adds indexes for foreign key columns that were missing covering indexes,
  which can lead to suboptimal query performance.

  ## Indexes Added
  - credit_transactions.idea_id
  - idea_promotions.user_id
  - platform_fees.transaction_id
  - recruitment_fees.project_id
  - reputation_events.idea_id
  - user_subscriptions.plan_id

  ## Performance Impact
  These indexes will significantly improve:
  - JOIN performance on foreign key relationships
  - CASCADE delete operations
  - Query planning for related table lookups
*/

-- Add index for credit_transactions.idea_id
CREATE INDEX IF NOT EXISTS idx_credit_transactions_idea_id
ON public.credit_transactions(idea_id);

-- Add index for idea_promotions.user_id
CREATE INDEX IF NOT EXISTS idx_idea_promotions_user_id
ON public.idea_promotions(user_id);

-- Add index for platform_fees.transaction_id
CREATE INDEX IF NOT EXISTS idx_platform_fees_transaction_id
ON public.platform_fees(transaction_id);

-- Add index for recruitment_fees.project_id
CREATE INDEX IF NOT EXISTS idx_recruitment_fees_project_id
ON public.recruitment_fees(project_id);

-- Add index for reputation_events.idea_id
CREATE INDEX IF NOT EXISTS idx_reputation_events_idea_id
ON public.reputation_events(idea_id);

-- Add index for user_subscriptions.plan_id
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan_id
ON public.user_subscriptions(plan_id);
