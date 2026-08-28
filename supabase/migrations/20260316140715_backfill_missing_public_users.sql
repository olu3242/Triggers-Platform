/*
  # Backfill Missing Public Users

  1. Purpose
    - Finds auth.users that don't have corresponding public.users records
    - Creates missing public.users records with default values
    - Initializes missing vote_credits records
    - Initializes missing notification_preferences records

  2. Changes
    - Backfills public.users from auth.users
    - Backfills vote_credits for users (balance, total_earned, total_spent)
    - Backfills notification_preferences for users (email_* columns)
    - Logs count of records created

  3. Security
    - Read-only on auth.users
    - Inserts only missing records (ON CONFLICT DO NOTHING)
    - Safe to run multiple times (idempotent)
*/

-- Backfill missing public.users records
DO $$
DECLARE
  users_created integer := 0;
  credits_created integer := 0;
  prefs_created integer := 0;
BEGIN
  -- Insert missing public.users from auth.users
  INSERT INTO public.users (
    id,
    email,
    name,
    role,
    status,
    reputation,
    skills,
    languages,
    availability_status,
    created_at
  )
  SELECT 
    au.id,
    au.email,
    COALESCE(
      au.raw_user_meta_data->>'full_name',
      au.raw_user_meta_data->>'name',
      au.raw_user_meta_data->>'display_name',
      split_part(au.email, '@', 1),
      'User'
    ) as name,
    'citizen' as role,
    'active' as status,
    0 as reputation,
    ARRAY[]::text[] as skills,
    ARRAY[]::text[] as languages,
    'available' as availability_status,
    au.created_at
  FROM auth.users au
  LEFT JOIN public.users pu ON au.id = pu.id
  WHERE pu.id IS NULL
    AND au.email IS NOT NULL
  ON CONFLICT (id) DO NOTHING;
  
  GET DIAGNOSTICS users_created = ROW_COUNT;

  -- Initialize missing vote_credits
  INSERT INTO public.vote_credits (
    user_id,
    balance,
    total_earned,
    total_spent,
    created_at,
    updated_at
  )
  SELECT 
    u.id,
    100 as balance, -- Starting balance
    100 as total_earned,
    0 as total_spent,
    NOW() as created_at,
    NOW() as updated_at
  FROM public.users u
  LEFT JOIN public.vote_credits vc ON u.id = vc.user_id
  WHERE vc.user_id IS NULL
  ON CONFLICT (user_id) DO NOTHING;
  
  GET DIAGNOSTICS credits_created = ROW_COUNT;

  -- Initialize missing notification_preferences
  INSERT INTO public.notification_preferences (
    user_id,
    email_signup_welcome,
    email_signin_alert,
    email_waitlist_update,
    email_idea_updates,
    email_trigger_alerts,
    email_squad_invites,
    email_funding_updates,
    email_governance_votes,
    email_weekly_digest,
    created_at,
    updated_at
  )
  SELECT 
    u.id,
    true as email_signup_welcome,
    true as email_signin_alert,
    true as email_waitlist_update,
    true as email_idea_updates,
    true as email_trigger_alerts,
    true as email_squad_invites,
    true as email_funding_updates,
    true as email_governance_votes,
    true as email_weekly_digest,
    NOW() as created_at,
    NOW() as updated_at
  FROM public.users u
  LEFT JOIN public.notification_preferences np ON u.id = np.user_id
  WHERE np.user_id IS NULL
  ON CONFLICT (user_id) DO NOTHING;
  
  GET DIAGNOSTICS prefs_created = ROW_COUNT;

  -- Log results
  RAISE NOTICE 'Backfill complete: % users, % vote_credits, % notification_preferences created', 
    users_created, credits_created, prefs_created;
END $$;
