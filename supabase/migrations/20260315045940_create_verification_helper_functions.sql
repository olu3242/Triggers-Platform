/*
  # Migration Verification Helper Functions
  
  1. New Functions
    - `get_table_columns` - Returns column information for a table
    - `check_rls_enabled` - Checks if RLS is enabled for a table
    - `get_table_policies` - Returns RLS policies for a table
    
  2. Purpose
    - Support the Migration Verification Dashboard
    - Provide table metadata and security information
    - Enable real-time verification of database schema
*/

-- Function to get table columns
CREATE OR REPLACE FUNCTION get_table_columns(table_name text)
RETURNS TABLE (
  name text,
  data_type text,
  is_nullable boolean,
  column_default text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    column_name::text,
    data_type::text,
    (is_nullable = 'YES')::boolean,
    column_default::text
  FROM information_schema.columns
  WHERE table_schema = 'public' 
    AND table_name = $1
  ORDER BY ordinal_position;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if RLS is enabled
CREATE OR REPLACE FUNCTION check_rls_enabled(table_name text)
RETURNS boolean AS $$
DECLARE
  rls_enabled boolean;
BEGIN
  SELECT relrowsecurity INTO rls_enabled
  FROM pg_class
  WHERE relname = table_name
    AND relnamespace = 'public'::regnamespace;
  
  RETURN COALESCE(rls_enabled, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get table policies
CREATE OR REPLACE FUNCTION get_table_policies(table_name text)
RETURNS TABLE (
  policyname text,
  cmd text,
  roles text[],
  qual text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.policyname::text,
    p.cmd::text,
    p.roles::text[],
    pg_get_expr(p.qual, p.polrelid)::text
  FROM pg_policies p
  WHERE p.schemaname = 'public' 
    AND p.tablename = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_table_columns(text) TO authenticated;
GRANT EXECUTE ON FUNCTION check_rls_enabled(text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_table_policies(text) TO authenticated;

-- Also grant to anon for public verification page
GRANT EXECUTE ON FUNCTION get_table_columns(text) TO anon;
GRANT EXECUTE ON FUNCTION check_rls_enabled(text) TO anon;
GRANT EXECUTE ON FUNCTION get_table_policies(text) TO anon;
