/*
  # Create Triggers Platform Schema

  ## Overview
  This migration creates the complete database schema for the Triggers automation platform,
  enabling users to create, manage, and execute automated workflows with triggers and actions.

  ## New Tables
  
  ### workflows
  - `id` (uuid, primary key) - Unique workflow identifier
  - `user_id` (uuid, foreign key) - Owner of the workflow
  - `name` (text) - Workflow name
  - `description` (text) - Workflow description
  - `is_active` (boolean) - Whether workflow is enabled
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### triggers
  - `id` (uuid, primary key) - Unique trigger identifier
  - `workflow_id` (uuid, foreign key) - Associated workflow
  - `trigger_type` (text) - Type of trigger (schedule, webhook, email, etc.)
  - `config` (jsonb) - Trigger configuration
  - `created_at` (timestamptz) - Creation timestamp

  ### actions
  - `id` (uuid, primary key) - Unique action identifier
  - `workflow_id` (uuid, foreign key) - Associated workflow
  - `action_type` (text) - Type of action (email, webhook, database, etc.)
  - `config` (jsonb) - Action configuration
  - `order` (integer) - Execution order in workflow
  - `created_at` (timestamptz) - Creation timestamp

  ### executions
  - `id` (uuid, primary key) - Unique execution identifier
  - `workflow_id` (uuid, foreign key) - Workflow that was executed
  - `trigger_id` (uuid, foreign key) - Trigger that initiated execution
  - `status` (text) - Execution status (pending, running, success, failed)
  - `started_at` (timestamptz) - Execution start time
  - `completed_at` (timestamptz) - Execution completion time
  - `error_message` (text) - Error message if failed

  ### execution_logs
  - `id` (uuid, primary key) - Unique log identifier
  - `execution_id` (uuid, foreign key) - Associated execution
  - `action_id` (uuid, foreign key) - Action that generated the log
  - `log_level` (text) - Log level (info, warning, error)
  - `message` (text) - Log message
  - `metadata` (jsonb) - Additional log metadata
  - `created_at` (timestamptz) - Log creation time

  ## Security
  - Enable RLS on all tables
  - Users can only access their own workflows and related data
  - Execution logs are readable by workflow owners
*/

-- Create workflows table
CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create triggers table
CREATE TABLE IF NOT EXISTS triggers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid REFERENCES workflows(id) ON DELETE CASCADE NOT NULL,
  trigger_type text NOT NULL,
  config jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create actions table
CREATE TABLE IF NOT EXISTS actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid REFERENCES workflows(id) ON DELETE CASCADE NOT NULL,
  action_type text NOT NULL,
  config jsonb DEFAULT '{}'::jsonb,
  "order" integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create executions table
CREATE TABLE IF NOT EXISTS executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid REFERENCES workflows(id) ON DELETE CASCADE NOT NULL,
  trigger_id uuid REFERENCES triggers(id) ON DELETE SET NULL,
  status text DEFAULT 'pending',
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  error_message text
);

-- Create execution_logs table
CREATE TABLE IF NOT EXISTS execution_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid REFERENCES executions(id) ON DELETE CASCADE NOT NULL,
  action_id uuid REFERENCES actions(id) ON DELETE SET NULL,
  log_level text DEFAULT 'info',
  message text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_logs ENABLE ROW LEVEL SECURITY;

-- Policies for workflows table
CREATE POLICY "Users can view own workflows"
  ON workflows FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own workflows"
  ON workflows FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workflows"
  ON workflows FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own workflows"
  ON workflows FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for triggers table
CREATE POLICY "Users can view own triggers"
  ON triggers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = triggers.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create triggers for own workflows"
  ON triggers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = triggers.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own triggers"
  ON triggers FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = triggers.workflow_id
      AND workflows.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = triggers.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own triggers"
  ON triggers FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = triggers.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

-- Policies for actions table
CREATE POLICY "Users can view own actions"
  ON actions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = actions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create actions for own workflows"
  ON actions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = actions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own actions"
  ON actions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = actions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = actions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own actions"
  ON actions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = actions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

-- Policies for executions table
CREATE POLICY "Users can view own executions"
  ON executions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = executions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create executions for own workflows"
  ON executions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = executions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own executions"
  ON executions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = executions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workflows
      WHERE workflows.id = executions.workflow_id
      AND workflows.user_id = auth.uid()
    )
  );

-- Policies for execution_logs table
CREATE POLICY "Users can view own execution logs"
  ON execution_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM executions
      JOIN workflows ON workflows.id = executions.workflow_id
      WHERE executions.id = execution_logs.execution_id
      AND workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create execution logs for own executions"
  ON execution_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM executions
      JOIN workflows ON workflows.id = executions.workflow_id
      WHERE executions.id = execution_logs.execution_id
      AND workflows.user_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_workflows_user_id ON workflows(user_id);
CREATE INDEX IF NOT EXISTS idx_triggers_workflow_id ON triggers(workflow_id);
CREATE INDEX IF NOT EXISTS idx_actions_workflow_id ON actions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_executions_workflow_id ON executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_execution_logs_execution_id ON execution_logs(execution_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_workflows_updated_at
  BEFORE UPDATE ON workflows
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();