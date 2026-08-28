/* Prevent callers from using the SECURITY DEFINER fallback to inspect/sync another auth user. */
REVOKE ALL ON FUNCTION public.handle_new_auth_user_manual(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user_manual(uuid) FROM authenticated;

CREATE OR REPLACE FUNCTION public.ensure_current_user_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  RETURN public.handle_new_auth_user_manual(current_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_current_user_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_current_user_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_current_user_profile() TO service_role;
