/*
  # Add User Sync Health Check Function

  1. Purpose
    - Provides a function to check if auth.users and public.users are in sync
    - Returns diagnostic information about orphaned users
    - Can be called from admin dashboard or edge functions

  2. New Functions
    - `check_user_sync_health()` - Returns JSON with sync status

  3. Returns
    - total_auth_users: Count of users in auth.users
    - total_public_users: Count of users in public.users
    - orphaned_auth_users: Auth users without public.users record
    - orphaned_public_users: Public users without auth.users record (shouldn't happen)
    - missing_vote_credits: Users without vote_credits
    - missing_notification_preferences: Users without notification_preferences
    - sync_trigger_exists: Whether the sync trigger is installed
    - is_healthy: Overall health status

  4. Security
    - Can only be called by authenticated users
    - Restricted to admin users via RLS if needed
*/

-- Create health check function
CREATE OR REPLACE FUNCTION public.check_user_sync_health()
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  result jsonb;
  auth_count integer;
  public_count integer;
  orphaned_auth integer;
  orphaned_public integer;
  missing_credits integer;
  missing_prefs integer;
  trigger_exists boolean;
BEGIN
  -- Count auth users
  SELECT COUNT(*) INTO auth_count FROM auth.users;
  
  -- Count public users
  SELECT COUNT(*) INTO public_count FROM public.users;
  
  -- Count orphaned auth users (in auth but not in public)
  SELECT COUNT(*) INTO orphaned_auth
  FROM auth.users au
  LEFT JOIN public.users pu ON au.id = pu.id
  WHERE pu.id IS NULL AND au.email IS NOT NULL;
  
  -- Count orphaned public users (in public but not in auth)
  SELECT COUNT(*) INTO orphaned_public
  FROM public.users pu
  LEFT JOIN auth.users au ON pu.id = au.id
  WHERE au.id IS NULL;
  
  -- Count users without vote credits
  SELECT COUNT(*) INTO missing_credits
  FROM public.users u
  LEFT JOIN public.vote_credits vc ON u.id = vc.user_id
  WHERE vc.user_id IS NULL;
  
  -- Count users without notification preferences
  SELECT COUNT(*) INTO missing_prefs
  FROM public.users u
  LEFT JOIN public.notification_preferences np ON u.id = np.user_id
  WHERE np.user_id IS NULL;
  
  -- Check if sync trigger exists
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  -- Build result JSON
  result := jsonb_build_object(
    'total_auth_users', auth_count,
    'total_public_users', public_count,
    'orphaned_auth_users', orphaned_auth,
    'orphaned_public_users', orphaned_public,
    'missing_vote_credits', missing_credits,
    'missing_notification_preferences', missing_prefs,
    'sync_trigger_exists', trigger_exists,
    'is_healthy', (orphaned_auth = 0 AND missing_credits = 0 AND missing_prefs = 0 AND trigger_exists),
    'checked_at', NOW()
  );
  
  RETURN result;
END;
$$;

-- Add comment
COMMENT ON FUNCTION public.check_user_sync_health() IS 'Returns diagnostic information about user sync status between auth.users and public.users';

-- Grant execute to authenticated users (can be restricted further via RLS)
GRANT EXECUTE ON FUNCTION public.check_user_sync_health() TO authenticated;
