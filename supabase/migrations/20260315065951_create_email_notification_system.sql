/*
  # Email Notification System

  1. New Tables
    - email_templates: Store reusable email templates
    - email_queue: Queue for emails to be sent
    - email_delivery_log: Track email delivery status
    - notification_preferences: User email notification preferences

  2. Features
    - Template-based email system
    - Email queue for reliable delivery
    - Delivery tracking and retry logic
    - User preferences for notification types

  3. Security
    - RLS policies for user access
    - Admin access for templates and logs
*/

-- Email templates table
CREATE TABLE IF NOT EXISTS public.email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text UNIQUE NOT NULL,
  subject text NOT NULL,
  html_body text NOT NULL,
  text_body text NOT NULL,
  variables jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage email templates" ON public.email_templates
  FOR ALL TO authenticated
  USING ((SELECT is_admin(auth.uid())));

CREATE POLICY "Anyone can read active templates" ON public.email_templates
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Email queue table
CREATE TABLE IF NOT EXISTS public.email_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL,
  from_email text DEFAULT 'notifications@triggers.app',
  subject text NOT NULL,
  html_body text NOT NULL,
  text_body text NOT NULL,
  template_key text,
  template_variables jsonb DEFAULT '{}'::jsonb,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  priority integer DEFAULT 5,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  attempts integer DEFAULT 0,
  max_attempts integer DEFAULT 3,
  scheduled_for timestamptz DEFAULT now(),
  sent_at timestamptz,
  error_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own emails in queue" ON public.email_queue
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "System can insert emails to queue" ON public.email_queue
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can view all email queue" ON public.email_queue
  FOR SELECT TO authenticated
  USING ((SELECT is_admin(auth.uid())));

CREATE POLICY "System can update email queue status" ON public.email_queue
  FOR UPDATE TO authenticated
  USING (true);

-- Email delivery log
CREATE TABLE IF NOT EXISTS public.email_delivery_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_queue_id uuid REFERENCES public.email_queue(id) ON DELETE CASCADE,
  to_email text NOT NULL,
  subject text NOT NULL,
  status text NOT NULL CHECK (status IN ('delivered', 'bounced', 'failed', 'opened', 'clicked')),
  provider_response jsonb,
  delivered_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.email_delivery_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view delivery logs" ON public.email_delivery_log
  FOR SELECT TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- User notification preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  email_signup_welcome boolean DEFAULT true,
  email_signin_alert boolean DEFAULT true,
  email_waitlist_update boolean DEFAULT true,
  email_idea_updates boolean DEFAULT true,
  email_trigger_alerts boolean DEFAULT true,
  email_squad_invites boolean DEFAULT true,
  email_funding_updates boolean DEFAULT true,
  email_governance_votes boolean DEFAULT true,
  email_weekly_digest boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notification preferences" ON public.notification_preferences
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own notification preferences" ON public.notification_preferences
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "System can insert notification preferences" ON public.notification_preferences
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON public.email_queue(status);
CREATE INDEX IF NOT EXISTS idx_email_queue_scheduled_for ON public.email_queue(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_email_queue_user_id ON public.email_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_email_queue_priority ON public.email_queue(priority DESC);
CREATE INDEX IF NOT EXISTS idx_email_delivery_log_queue_id ON public.email_delivery_log(email_queue_id);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON public.notification_preferences(user_id);

-- Function to insert default notification preferences
CREATE OR REPLACE FUNCTION public.create_default_notification_preferences()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Trigger to create default preferences on user signup
DROP TRIGGER IF EXISTS create_notification_preferences_on_signup ON auth.users;
CREATE TRIGGER create_notification_preferences_on_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_notification_preferences();

-- Function to queue email
CREATE OR REPLACE FUNCTION public.queue_email(
  p_to_email text,
  p_subject text,
  p_html_body text,
  p_text_body text,
  p_template_key text DEFAULT NULL,
  p_template_variables jsonb DEFAULT '{}'::jsonb,
  p_user_id uuid DEFAULT NULL,
  p_priority integer DEFAULT 5
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email_id uuid;
BEGIN
  INSERT INTO public.email_queue (
    to_email,
    subject,
    html_body,
    text_body,
    template_key,
    template_variables,
    user_id,
    priority
  ) VALUES (
    p_to_email,
    p_subject,
    p_html_body,
    p_text_body,
    p_template_key,
    p_template_variables,
    p_user_id,
    p_priority
  )
  RETURNING id INTO v_email_id;
  
  RETURN v_email_id;
END;
$$;

-- Insert default email templates
INSERT INTO public.email_templates (template_key, subject, html_body, text_body, variables) VALUES
('welcome_signup', 'Welcome to TRIGGERS', 
'<html><body><h1>Welcome to TRIGGERS, {{name}}!</h1><p>Thank you for signing up. Your account has been created successfully.</p><p>Get started by creating your first trigger and joining the movement for change.</p><p><a href="{{app_url}}">Sign in to your account</a></p></body></html>',
'Welcome to TRIGGERS, {{name}}!\n\nThank you for signing up. Your account has been created successfully.\n\nGet started by creating your first trigger and joining the movement for change.\n\nSign in: {{app_url}}',
'["name", "app_url"]'::jsonb),

('signin_alert', 'New Sign-In to Your TRIGGERS Account',
'<html><body><h2>New Sign-In Detected</h2><p>Hi {{name}},</p><p>We detected a new sign-in to your TRIGGERS account.</p><p><strong>Time:</strong> {{signin_time}}<br><strong>Location:</strong> {{location}}<br><strong>Device:</strong> {{device}}</p><p>If this wasn''t you, please secure your account immediately.</p></body></html>',
'New Sign-In Detected\n\nHi {{name}},\n\nWe detected a new sign-in to your TRIGGERS account.\n\nTime: {{signin_time}}\nLocation: {{location}}\nDevice: {{device}}\n\nIf this wasn''t you, please secure your account immediately.',
'["name", "signin_time", "location", "device"]'::jsonb),

('waitlist_confirmation', 'You''re on the TRIGGERS Waitlist!',
'<html><body><h1>Thanks for Joining the Waitlist!</h1><p>Hi {{name}},</p><p>You''re now on the TRIGGERS waitlist. We''ll notify you as soon as access becomes available.</p><p>Your position: <strong>#{{position}}</strong></p><p>Stay tuned for updates!</p></body></html>',
'Thanks for Joining the Waitlist!\n\nHi {{name}},\n\nYou''re now on the TRIGGERS waitlist. We''ll notify you as soon as access becomes available.\n\nYour position: #{{position}}\n\nStay tuned for updates!',
'["name", "position"]'::jsonb),

('notification_general', 'Notification from TRIGGERS',
'<html><body><h2>{{title}}</h2><p>{{message}}</p><p><a href="{{action_url}}">{{action_text}}</a></p></body></html>',
'{{title}}\n\n{{message}}\n\n{{action_text}}: {{action_url}}',
'["title", "message", "action_url", "action_text"]'::jsonb)

ON CONFLICT (template_key) DO NOTHING;
