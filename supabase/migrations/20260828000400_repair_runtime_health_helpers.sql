/* Repair pre-existing health/sync helpers surfaced by clean local database lint. */

CREATE OR REPLACE FUNCTION public.get_table_columns(table_name text)
RETURNS TABLE (name text, data_type text, is_nullable boolean, column_default text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT c.column_name::text, c.data_type::text,
    (c.is_nullable = 'YES')::boolean, c.column_default::text
  FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = $1
  ORDER BY c.ordinal_position;
$$;

CREATE OR REPLACE FUNCTION public.get_table_policies(table_name text)
RETURNS TABLE (policyname text, cmd text, roles text[], qual text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p.policyname::text, p.cmd::text, p.roles::text[], p.qual::text
  FROM pg_catalog.pg_policies p
  WHERE p.schemaname = 'public' AND p.tablename = $1;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user_manual(auth_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text;
  v_name text;
  v_provider text;
BEGIN
  SELECT au.email,
    COALESCE(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name',
      au.raw_user_meta_data->>'display_name', split_part(au.email, '@', 1)),
    COALESCE(au.raw_app_meta_data->>'provider', au.raw_user_meta_data->>'provider', 'email')
  INTO v_email, v_name, v_provider
  FROM auth.users au WHERE au.id = auth_user_id;

  IF v_email IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Auth user not found or has no email');
  END IF;

  INSERT INTO public.users (
    id, email, name, role, status, reputation, skills, languages, availability_status, created_at
  ) VALUES (
    auth_user_id, v_email, v_name, 'citizen', 'active', 0,
    ARRAY[]::text[], ARRAY[]::text[], 'available', now()
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.vote_credits (user_id, balance, total_earned, total_spent, created_at, updated_at)
  VALUES (auth_user_id, 100, 100, 0, now(), now())
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.notification_preferences (user_id)
  VALUES (auth_user_id) ON CONFLICT (user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success', true, 'message', 'User synced successfully', 'user_id', auth_user_id,
    'email', v_email, 'provider', v_provider
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'message', SQLERRM, 'user_created', false);
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user_manual(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_auth_user_manual(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.create_graph_edge()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_TABLE_NAME = 'ideas' THEN
    INSERT INTO public.graph_edges (source_id, target_id, relation)
    VALUES (NEW.submitted_by, NEW.id, 'submitted');
  ELSIF TG_TABLE_NAME = 'innovation_triggers' THEN
    IF NEW.idea_id IS NOT NULL THEN
      INSERT INTO public.graph_edges (source_id, target_id, relation)
      VALUES (NEW.idea_id, NEW.id, 'activated');
    END IF;
  ELSIF TG_TABLE_NAME = 'squads' THEN
    INSERT INTO public.graph_edges (source_id, target_id, relation)
    VALUES (NEW.user_id, NEW.trigger_id, 'joined');
  END IF;
  RETURN NEW;
END;
$$;
