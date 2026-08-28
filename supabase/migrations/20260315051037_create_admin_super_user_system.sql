/*
  # Create Admin Super User System

  1. New Tables
    - `user_roles`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `role` (text) - 'admin', 'moderator', 'user'
      - `granted_by` (uuid, references auth.users) - admin who granted the role
      - `granted_at` (timestamptz)
      - `revoked_at` (timestamptz, nullable)
      - `is_active` (boolean)

    - `admin_activity_log`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, references auth.users)
      - `action` (text) - action performed
      - `target_type` (text) - type of entity affected
      - `target_id` (uuid) - id of affected entity
      - `metadata` (jsonb) - additional context
      - `created_at` (timestamptz)

  2. Functions
    - `is_admin(user_id uuid)` - Check if user has admin role
    - `is_super_admin(user_id uuid)` - Check if user is super admin (first admin)
    - `grant_admin_role(target_user_id uuid)` - Grant admin role to user
    - `log_admin_action(action text, target_type text, target_id uuid, metadata jsonb)` - Log admin actions

  3. Security
    - Enable RLS on all tables
    - Admins can view all data
    - Only admins can grant roles
    - All admin actions are logged
    - Super admin is the first user registered

  4. Initial Setup
    - Automatically grants admin role to first registered user
    - Creates trigger to auto-assign admin to first user
*/

-- Create user_roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'moderator', 'user')),
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  is_active boolean DEFAULT true,
  UNIQUE(user_id, role, is_active)
);

-- Create admin activity log table
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_admin_id ON admin_activity_log(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_created_at ON admin_activity_log(created_at DESC);

-- Function to check if a user is an admin
CREATE OR REPLACE FUNCTION is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM user_roles 
    WHERE user_id = check_user_id 
      AND role = 'admin' 
      AND is_active = true
      AND revoked_at IS NULL
  );
$$;

-- Function to check if a user is the super admin (first admin)
CREATE OR REPLACE FUNCTION is_super_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM user_roles 
    WHERE user_id = check_user_id 
      AND role = 'admin' 
      AND is_active = true
      AND revoked_at IS NULL
      AND granted_by IS NULL
  );
$$;

-- Function to grant admin role
CREATE OR REPLACE FUNCTION grant_admin_role(target_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_role_id uuid;
  v_granting_user_id uuid;
BEGIN
  v_granting_user_id := auth.uid();
  
  -- Check if granting user is admin (or if this is the first user)
  IF NOT is_admin(v_granting_user_id) AND EXISTS (SELECT 1 FROM user_roles WHERE role = 'admin' AND is_active = true) THEN
    RAISE EXCEPTION 'Only admins can grant admin roles';
  END IF;
  
  -- Revoke any existing admin roles for this user
  UPDATE user_roles 
  SET is_active = false, revoked_at = now()
  WHERE user_id = target_user_id 
    AND role = 'admin' 
    AND is_active = true;
  
  -- Grant new admin role
  INSERT INTO user_roles (user_id, role, granted_by, is_active)
  VALUES (target_user_id, 'admin', v_granting_user_id, true)
  RETURNING id INTO v_role_id;
  
  -- Log the action
  INSERT INTO admin_activity_log (admin_id, action, target_type, target_id, metadata)
  VALUES (
    v_granting_user_id,
    'grant_admin_role',
    'user',
    target_user_id,
    jsonb_build_object('role_id', v_role_id)
  );
  
  RETURN v_role_id;
END;
$$;

-- Function to log admin actions
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action text,
  p_target_type text DEFAULT NULL,
  p_target_id uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_log_id uuid;
  v_admin_id uuid;
BEGIN
  v_admin_id := auth.uid();
  
  -- Only allow admins to log actions
  IF NOT is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Only admins can log actions';
  END IF;
  
  INSERT INTO admin_activity_log (admin_id, action, target_type, target_id, metadata)
  VALUES (v_admin_id, p_action, p_target_type, p_target_id, p_metadata)
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

-- Function to auto-assign admin role to first user
CREATE OR REPLACE FUNCTION auto_assign_first_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if this is the first user (no other users exist)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id != NEW.id) THEN
    INSERT INTO user_roles (user_id, role, granted_by, is_active)
    VALUES (NEW.id, 'admin', NULL, true);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to auto-assign admin to first user
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created_assign_first_admin'
  ) THEN
    CREATE TRIGGER on_auth_user_created_assign_first_admin
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION auto_assign_first_admin();
  END IF;
END $$;

-- Enable RLS on user_roles
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can view all roles
CREATE POLICY "Admins can view all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- Policy: Users can view their own roles
CREATE POLICY "Users can view own roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Policy: Only admins can grant roles
CREATE POLICY "Admins can grant roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin(auth.uid()));

-- Policy: Only admins can revoke roles
CREATE POLICY "Admins can revoke roles"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()));

-- Enable RLS on admin_activity_log
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can view all activity logs
CREATE POLICY "Admins can view all activity logs"
  ON admin_activity_log FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- Policy: Admins can insert activity logs
CREATE POLICY "Admins can insert activity logs"
  ON admin_activity_log FOR INSERT
  TO authenticated
  WITH CHECK (is_admin(auth.uid()));

-- Grant admin role to existing first user if exists
DO $$
DECLARE
  v_first_user_id uuid;
BEGIN
  -- Find the first user (oldest created_at)
  SELECT id INTO v_first_user_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;
  
  -- If we found a user and they don't already have admin role
  IF v_first_user_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = v_first_user_id 
      AND role = 'admin' 
      AND is_active = true
  ) THEN
    INSERT INTO user_roles (user_id, role, granted_by, is_active)
    VALUES (v_first_user_id, 'admin', NULL, true);
  END IF;
END $$;
