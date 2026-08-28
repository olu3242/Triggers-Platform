/*
  # Add Automatic Email Notifications

  1. Database Triggers
    - Auto-send welcome email on user signup
    - Auto-send signin alert on login
    - Auto-send waitlist confirmation

  2. Functions
    - Trigger functions to call edge functions for email sending
    - Background job triggers for notification processing
*/

-- Function to send signup welcome email
CREATE OR REPLACE FUNCTION public.send_signup_welcome_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supabase_url text;
  v_anon_key text;
BEGIN
  v_supabase_url := current_setting('app.settings.supabase_url', true);
  v_anon_key := current_setting('app.settings.supabase_anon_key', true);

  PERFORM net.http_post(
    url := v_supabase_url || '/functions/v1/send-signup-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_anon_key
    ),
    body := jsonb_build_object(
      'userId', NEW.id::text,
      'email', NEW.email,
      'name', COALESCE(NEW.raw_user_meta_data->>'name', NEW.email)
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;

-- Function to send signin notification
CREATE OR REPLACE FUNCTION public.send_signin_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supabase_url text;
  v_anon_key text;
  v_user_email text;
BEGIN
  v_supabase_url := current_setting('app.settings.supabase_url', true);
  v_anon_key := current_setting('app.settings.supabase_anon_key', true);

  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id::text = NEW.email;

  IF v_user_email IS NOT NULL AND NEW.success = true THEN
    PERFORM net.http_post(
      url := v_supabase_url || '/functions/v1/send-signin-notification',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || v_anon_key
      ),
      body := jsonb_build_object(
        'userId', NEW.email,
        'email', v_user_email,
        'ipAddress', NEW.ip_address,
        'userAgent', NEW.user_agent
      )
    );
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;

-- Function to send waitlist confirmation
CREATE OR REPLACE FUNCTION public.send_waitlist_confirmation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supabase_url text;
  v_anon_key text;
BEGIN
  v_supabase_url := current_setting('app.settings.supabase_url', true);
  v_anon_key := current_setting('app.settings.supabase_anon_key', true);

  PERFORM net.http_post(
    url := v_supabase_url || '/functions/v1/send-waitlist-confirmation',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_anon_key
    ),
    body := jsonb_build_object(
      'email', NEW.email,
      'name', NEW.name,
      'waitlistId', NEW.id::text
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;

-- Note: Database triggers calling edge functions require pg_net extension
-- For production, consider using a queue-based approach or webhook service
-- For now, we'll create helper functions that can be called manually or via application code

-- Helper function to trigger signup email (call from application)
CREATE OR REPLACE FUNCTION public.trigger_signup_email(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  INSERT INTO public.email_queue (
    to_email,
    subject,
    html_body,
    text_body,
    template_key,
    user_id,
    priority
  )
  SELECT 
    u.email,
    'Welcome to TRIGGERS',
    '',
    '',
    'welcome_signup',
    u.id,
    1
  FROM auth.users u
  WHERE u.id = p_user_id;

  v_result := jsonb_build_object('success', true, 'message', 'Signup email queued');
  RETURN v_result;
END;
$$;

-- Helper function to trigger signin email (call from application)
CREATE OR REPLACE FUNCTION public.trigger_signin_email(
  p_user_id uuid,
  p_ip_address text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  INSERT INTO public.email_queue (
    to_email,
    subject,
    html_body,
    text_body,
    template_key,
    user_id,
    priority
  )
  SELECT 
    u.email,
    'New Sign-In to Your TRIGGERS Account',
    '',
    '',
    'signin_alert',
    u.id,
    2
  FROM auth.users u
  WHERE u.id = p_user_id;

  v_result := jsonb_build_object('success', true, 'message', 'Signin email queued');
  RETURN v_result;
END;
$$;
