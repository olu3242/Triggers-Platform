/*
  # Create Legal Acceptance and Social Propagation System

  1. New Tables
    - `legal_documents`
      - Stores platform legal documents and policies
      - Tracks versions and active status
    
    - `user_legal_acceptances`
      - Records user acceptance of specific legal documents
      - Includes metadata like IP address and user agent
    
    - `legal_policy_acknowledgements`
      - Tracks acknowledgement of specific policy keys
      - Supports granular consent tracking
    
    - `social_channels`
      - Defines available social media channels
      - Tracks channel status
    
    - `social_share_templates`
      - Pre-defined templates for safe social sharing
      - Channel-specific and type-specific templates
    
    - `social_propagation_campaigns`
      - Campaigns for promoting specific ideas/triggers
      - Links to ideas and tracks campaign status
    
    - `social_share_logs`
      - Logs all social sharing activity
      - Tracks user, idea, channel, and message details
    
    - `social_guardrail_flags`
      - Flags potential policy violations in social content
      - Tracks severity and resolution status

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
    - Restrict admin access to sensitive tables
    - Log all acceptance and sharing activity

  3. Important Notes
    - All tables support the legal compliance framework
    - Social propagation is designed for lawful promotion only
    - Guardrails enforce non-violence and constructive use
    - Consent tracking provides audit trail
*/

-- Legal documents table
CREATE TABLE IF NOT EXISTS legal_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_key text UNIQUE NOT NULL,
  title text NOT NULL,
  version text NOT NULL,
  category text NOT NULL,
  is_active boolean DEFAULT true,
  published_at timestamptz DEFAULT now(),
  content_url text,
  created_at timestamptz DEFAULT now()
);

-- User legal acceptances table
CREATE TABLE IF NOT EXISTS user_legal_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  legal_document_id uuid REFERENCES legal_documents(id) ON DELETE CASCADE,
  accepted boolean NOT NULL DEFAULT true,
  accepted_at timestamptz DEFAULT now(),
  acceptance_source text,
  acceptance_context text,
  ip_address text,
  user_agent text,
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Legal policy acknowledgements table
CREATE TABLE IF NOT EXISTS legal_policy_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  policy_key text NOT NULL,
  policy_version text NOT NULL,
  accepted boolean NOT NULL DEFAULT true,
  accepted_at timestamptz DEFAULT now(),
  acceptance_source text,
  acceptance_context text,
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Social channels table
CREATE TABLE IF NOT EXISTS social_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_key text UNIQUE NOT NULL,
  channel_name text NOT NULL,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Social share templates table
CREATE TABLE IF NOT EXISTS social_share_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text UNIQUE NOT NULL,
  template_name text NOT NULL,
  share_type text NOT NULL,
  channel_key text,
  title_template text,
  body_template text,
  cta_template text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Social propagation campaigns table (references ideas table)
CREATE TABLE IF NOT EXISTS social_propagation_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE,
  campaign_title text NOT NULL,
  campaign_type text NOT NULL,
  status text DEFAULT 'draft',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Social share logs table (references ideas table)
CREATE TABLE IF NOT EXISTS social_share_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES social_propagation_campaigns(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  channel_key text NOT NULL,
  share_type text NOT NULL,
  share_status text DEFAULT 'shared',
  message_snapshot jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Social guardrail flags table (references ideas table)
CREATE TABLE IF NOT EXISTS social_guardrail_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE,
  flag_type text NOT NULL,
  severity text DEFAULT 'warning',
  notes text,
  status text DEFAULT 'open',
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS user_legal_acceptances_user_idx ON user_legal_acceptances(user_id);
CREATE INDEX IF NOT EXISTS legal_policy_acknowledgements_user_idx ON legal_policy_acknowledgements(user_id);
CREATE INDEX IF NOT EXISTS legal_policy_acknowledgements_policy_idx ON legal_policy_acknowledgements(policy_key);
CREATE INDEX IF NOT EXISTS social_share_logs_idea_idx ON social_share_logs(idea_id);
CREATE INDEX IF NOT EXISTS social_share_logs_user_idx ON social_share_logs(user_id);
CREATE INDEX IF NOT EXISTS social_share_logs_channel_idx ON social_share_logs(channel_key);
CREATE INDEX IF NOT EXISTS social_guardrail_flags_idea_idx ON social_guardrail_flags(idea_id);

-- Enable RLS
ALTER TABLE legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_legal_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE legal_policy_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_share_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_propagation_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_share_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_guardrail_flags ENABLE ROW LEVEL SECURITY;

-- Legal documents policies (public read, admin write)
CREATE POLICY "Anyone can view active legal documents"
  ON legal_documents FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage legal documents"
  ON legal_documents FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- User legal acceptances policies
CREATE POLICY "Users can view own acceptances"
  ON user_legal_acceptances FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own acceptances"
  ON user_legal_acceptances FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all acceptances"
  ON user_legal_acceptances FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Legal policy acknowledgements policies
CREATE POLICY "Users can view own acknowledgements"
  ON legal_policy_acknowledgements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own acknowledgements"
  ON legal_policy_acknowledgements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all acknowledgements"
  ON legal_policy_acknowledgements FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Social channels policies
CREATE POLICY "Anyone can view active social channels"
  ON social_channels FOR SELECT
  USING (status = 'active');

CREATE POLICY "Admins can manage social channels"
  ON social_channels FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Social share templates policies
CREATE POLICY "Anyone can view active templates"
  ON social_share_templates FOR SELECT
  USING (active = true);

CREATE POLICY "Admins can manage templates"
  ON social_share_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Social propagation campaigns policies
CREATE POLICY "Users can view campaigns for visible ideas"
  ON social_propagation_campaigns FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ideas
      WHERE ideas.id = social_propagation_campaigns.idea_id
    )
  );

CREATE POLICY "Users can create campaigns for their ideas"
  ON social_propagation_campaigns FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ideas
      WHERE ideas.id = idea_id
      AND ideas.submitted_by = auth.uid()
    )
  );

CREATE POLICY "Campaign creators can update own campaigns"
  ON social_propagation_campaigns FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- Social share logs policies
CREATE POLICY "Users can view own share logs"
  ON social_share_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create share logs"
  ON social_share_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all share logs"
  ON social_share_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Social guardrail flags policies
CREATE POLICY "Admins can view guardrail flags"
  ON social_guardrail_flags FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'reviewer')
    )
  );

CREATE POLICY "Admins can manage guardrail flags"
  ON social_guardrail_flags FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Seed initial legal documents
INSERT INTO legal_documents (doc_key, title, version, category) VALUES
  ('terms_of_service', 'Terms of Service', 'v1.0', 'legal'),
  ('community_guidelines', 'Community Guidelines', 'v1.0', 'legal'),
  ('responsible_innovation', 'Responsible Innovation Policy', 'v1.0', 'policy'),
  ('ai_safety_policy', 'AI Safety Policy', 'v1.0', 'policy'),
  ('global_compliance', 'Global Compliance Policy', 'v1.0', 'policy'),
  ('warranty_disclaimer', 'Warranty & Disclaimers', 'v1.0', 'legal'),
  ('sponsor_terms', 'Sponsor Terms', 'v1.0', 'legal'),
  ('partner_terms', 'Partner Terms', 'v1.0', 'legal'),
  ('ide_access_terms', 'IDE Access Terms', 'v1.0', 'legal'),
  ('api_safe_use', 'API Safe Use Terms', 'v1.0', 'legal')
ON CONFLICT (doc_key) DO NOTHING;

-- Seed social channels
INSERT INTO social_channels (channel_key, channel_name, status) VALUES
  ('x', 'X (Twitter)', 'active'),
  ('facebook', 'Facebook', 'active'),
  ('linkedin', 'LinkedIn', 'active'),
  ('instagram', 'Instagram', 'active'),
  ('whatsapp', 'WhatsApp', 'active'),
  ('telegram', 'Telegram', 'active'),
  ('email_copy', 'Email Copy', 'active')
ON CONFLICT (channel_key) DO NOTHING;

-- Seed safe share templates
INSERT INTO social_share_templates (template_key, template_name, share_type, channel_key, title_template, body_template, cta_template, active) VALUES
  ('trigger_launch_general', 'Trigger Launch - General', 'trigger_launch', null, 
   'A new Trigger is live on TRIGGERS', 
   'This lawful, constructive initiative is now active on TRIGGERS. Explore the idea, follow its progress, and support meaningful coordinated action.',
   'Explore Active Trigger', true),
  ('milestone_update_general', 'Milestone Update - General', 'milestone_update', null,
   'Progress update from TRIGGERS',
   'A Trigger has reached a new milestone. See what changed, what''s next, and how supporters, partners, and sponsors can engage constructively.',
   'View Progress', true),
  ('sponsor_call_general', 'Sponsor Call - General', 'sponsor_call', null,
   'Sponsor a validated opportunity',
   'This Trigger is moving through a structured workflow with accountability, visibility, and measurable progress. Sponsors and partners can now review opportunities to support it.',
   'Sponsor a Trigger', true),
  ('partner_call_general', 'Partner Call - General', 'partner_call', null,
   'Partner opportunity on TRIGGERS',
   'A validated initiative needs strategic partners, implementation support, or enablement collaboration. Explore how your organization can contribute.',
   'Become a Partner', true),
  ('community_support_general', 'Community Support - General', 'community_support', null,
   'Join the movement',
   'Support this lawful, constructive initiative by following its progress, contributing expertise, or spreading the word responsibly.',
   'Join the Movement', true),
  ('success_story_general', 'Success Story - General', 'success_story', null,
   'TRIGGERS success story',
   'See how coordinated action, validation, and structured execution helped turn a promising idea into measurable outcomes.',
   'Read Success Story', true)
ON CONFLICT (template_key) DO NOTHING;