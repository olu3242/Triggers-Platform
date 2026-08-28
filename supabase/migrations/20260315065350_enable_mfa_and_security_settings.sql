/*
  # Enable MFA and Security Settings

  1. Security Enhancements
    - Add support for tracking MFA enrollment
    - Add login attempt tracking for rate limiting
    - Add session management for timeout policies

  2. New Tables
    - mfa_enrollment: Track user MFA setup status
    - login_attempts: Track failed login attempts for security
    - user_sessions: Track active sessions with timeout

  3. Security Features
    - Rate limiting through login attempts tracking
    - Session timeout support
    - MFA enrollment tracking
*/

-- MFA enrollment tracking
CREATE TABLE IF NOT EXISTS public.mfa_enrollment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  enabled boolean DEFAULT false,
  enrolled_at timestamptz,
  backup_codes text[],
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.mfa_enrollment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own MFA enrollment" ON public.mfa_enrollment
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own MFA enrollment" ON public.mfa_enrollment
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert own MFA enrollment" ON public.mfa_enrollment
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Login attempts tracking for rate limiting
CREATE TABLE IF NOT EXISTS public.login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  ip_address text,
  success boolean DEFAULT false,
  attempted_at timestamptz DEFAULT now(),
  failure_reason text,
  user_agent text
);

ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "System can insert login attempts" ON public.login_attempts
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can view own login attempts" ON public.login_attempts
  FOR SELECT TO authenticated
  USING (
    email IN (SELECT email FROM auth.users WHERE id = (SELECT auth.uid()))
  );

CREATE POLICY "Admins can view all login attempts" ON public.login_attempts
  FOR SELECT TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- User sessions for timeout management
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_token text NOT NULL UNIQUE,
  ip_address text,
  user_agent text,
  last_activity timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" ON public.user_sessions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own sessions" ON public.user_sessions
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "System can insert sessions" ON public.user_sessions
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_mfa_enrollment_user_id ON public.mfa_enrollment(user_id);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON public.login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_attempted_at ON public.login_attempts(attempted_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON public.user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_last_activity ON public.user_sessions(last_activity);

-- Function to check if user is locked out due to failed attempts
CREATE OR REPLACE FUNCTION public.is_user_locked_out(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_failed_attempts integer;
  v_lockout_threshold integer := 5;
  v_lockout_window interval := interval '15 minutes';
BEGIN
  SELECT COUNT(*)
  INTO v_failed_attempts
  FROM login_attempts
  WHERE email = p_email
    AND success = false
    AND attempted_at > now() - v_lockout_window;
  
  RETURN v_failed_attempts >= v_lockout_threshold;
END;
$$;

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION public.cleanup_expired_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE user_sessions
  SET is_active = false
  WHERE expires_at < now() AND is_active = true;
END;
$$;

-- Function to update session activity
CREATE OR REPLACE FUNCTION public.update_session_activity(p_session_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE user_sessions
  SET last_activity = now()
  WHERE session_token = p_session_token
    AND is_active = true
    AND expires_at > now();
END;
$$;
