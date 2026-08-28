/*
  # Add Manual User Sync Function

  1. Purpose
    - Provides a function that can be called manually to sync a specific auth user to public.users
    - Used as a fallback when automatic trigger doesn't fire
    - Can be called from edge functions or client code

  2. New Functions
    - `handle_new_auth_user_manual(auth_user_id)` - Manually syncs a specific user

  3. Security
    - Can be called by authenticated users
    - Only syncs the user if they don't already exist in public.users

  4. Returns
    - JSON object with success status and created user info
*/

-- Create manual sync function
CREATE OR REPLACE FUNCTION public.handle_new_auth_user_manual(auth_user_id uuid)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_email text;
  user_name text;
  auth_provider text;
  result jsonb;
BEGIN
  -- Check if user already exists in public.users
  IF EXISTS (SELECT 1 FROM public.users WHERE id = auth_user_id) THEN
    RETURN jsonb_build_object(
      'success', true,
      'message', 'User already exists in public.users',
      'user_created', false,
      'credits_created', false,
      'prefs_created', false
    );
  END IF;

  -- Get auth user data
  SELECT 
    au.email,
    COALESCE(
      au.raw_user_meta_data->>'full_name',
      au.raw_user_meta_data->>'name',
      au.raw_user_meta_data->>'display_name',
      split_part(au.email, '@', 1)
    ),
    COALESCE(
      au.raw_app_meta_data->>'provider',
      au.raw_user_meta_data->>'provider',
      'email'
    )
  INTO user_email, user_name, auth_provider
  FROM auth.users au
  WHERE au.id = auth_user_id;

  -- If no email found, cannot create user
  IF user_email IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Auth user not found or has no email',
      'user_created', false
    );
  END IF;

  -- Insert into public.users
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
  ) VALUES (
    auth_user_id,
    user_email,
    user_name,
    'citizen',
    'active',
    0,
    ARRAY[]::text[],
    ARRAY[]::text[],
    'available',
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  -- Initialize vote_credits
  INSERT INTO public.vote_credits (
    user_id,
    balance,
    total_earned,
    total_spent,
    created_at,
    updated_at
  ) VALUES (
    auth_user_id,
    100,
    100,
    0,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Initialize notification_preferences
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
  ) VALUES (
    auth_user_id,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Build result
  result := jsonb_build_object(
    'success', true,
    'message', 'User synced successfully',
    'user_id', auth_user_id,
    'email', user_email,
    'provider', auth_provider
  );

  RETURN result;

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', SQLERRM,
      'user_created', false
    );
END;
$$;

-- Add comment
COMMENT ON FUNCTION public.handle_new_auth_user_manual(uuid) IS 'Manually syncs a specific auth user to public.users. Used as fallback when automatic trigger does not fire.';

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.handle_new_auth_user_manual(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_auth_user_manual(uuid) TO service_role;
