/*
  # Create Task Automation System

  1. New Tables
    - squad_tasks: Tasks assigned to squad members
    - squad_onboarding: Onboarding tracking for new squad members
    - squad_task_templates: Reusable task templates for role-based assignment
    - milestone_task_templates: Tasks triggered by milestone completion
    - stage_milestone_templates: Milestones created on stage transition
    - milestones: Trigger milestone tracking

  2. Extend Existing Tables
    - Add stage transition tracking to innovation_triggers

  3. Seed Data
    - Starter task templates for common roles
    - Milestone-driven task templates
    - Stage-specific milestone templates

  4. Security
    - Enable RLS on all new tables
    - Add appropriate policies for authenticated users
*/

CREATE TABLE IF NOT EXISTS milestones (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text DEFAULT 'open',
  stage_name text,
  task_generation_status text DEFAULT 'pending',
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view milestones for triggers they can access"
  ON milestones FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Trigger owners can manage milestones"
  ON milestones FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM innovation_triggers t
      INNER JOIN ideas i ON t.idea_id = i.id
      WHERE t.id = milestones.trigger_id
      AND i.submitted_by = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS squad_tasks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE,
  milestone_id uuid REFERENCES milestones(id) ON DELETE SET NULL,
  assigned_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  role_name text,
  title text NOT NULL,
  description text,
  status text DEFAULT 'open',
  priority text DEFAULT 'medium',
  task_type text DEFAULT 'manual',
  source text DEFAULT 'system',
  onboarding_linked boolean DEFAULT false,
  due_date timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE squad_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view squad tasks for their triggers"
  ON squad_tasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM squads
      WHERE squads.trigger_id = squad_tasks.trigger_id
      AND squads.user_id = auth.uid()
    )
    OR
    assigned_user_id = auth.uid()
  );

CREATE POLICY "Squad members can update their own tasks"
  ON squad_tasks FOR UPDATE
  TO authenticated
  USING (assigned_user_id = auth.uid())
  WITH CHECK (assigned_user_id = auth.uid());

CREATE TABLE IF NOT EXISTS squad_onboarding (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_id uuid REFERENCES innovation_triggers(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  role_name text,
  welcome_message text,
  first_steps jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(trigger_id, user_id)
);

ALTER TABLE squad_onboarding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own onboarding"
  ON squad_onboarding FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own onboarding"
  ON squad_onboarding FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS squad_task_templates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_name text,
  trigger_stage text,
  title text NOT NULL,
  description text,
  priority text DEFAULT 'medium',
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE squad_task_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view task templates"
  ON squad_task_templates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage task templates"
  ON squad_task_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS milestone_task_templates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  milestone_title text NOT NULL,
  trigger_stage text,
  role_name text,
  title text NOT NULL,
  description text,
  priority text DEFAULT 'medium',
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE milestone_task_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view milestone task templates"
  ON milestone_task_templates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage milestone task templates"
  ON milestone_task_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS stage_milestone_templates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  trigger_stage text NOT NULL,
  title text NOT NULL,
  description text,
  priority integer DEFAULT 1,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stage_milestone_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view stage milestone templates"
  ON stage_milestone_templates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage stage milestone templates"
  ON stage_milestone_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'previous_stage'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN previous_stage text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'stage_changed_at'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN stage_changed_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'stage_transition_status'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN stage_transition_status text DEFAULT 'idle';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'funding_ready'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN funding_ready boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'governance_review_needed'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN governance_review_needed boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'submitted_by'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN submitted_by uuid REFERENCES users(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'innovation_triggers' AND column_name = 'momentum_score'
  ) THEN
    ALTER TABLE innovation_triggers ADD COLUMN momentum_score integer DEFAULT 0;
  END IF;
END $$;

INSERT INTO squad_task_templates (role_name, trigger_stage, title, description, priority)
VALUES
  ('AI Engineer', 'validation', 'Review technical feasibility', 'Review the trigger concept and identify the minimum technical architecture required.', 'high'),
  ('AI Engineer', 'validation', 'Define MVP scope', 'Propose the minimum viable system that can be built first.', 'high'),
  ('Product Designer', 'validation', 'Draft user flow', 'Map the first user journey and identify the main interaction points.', 'medium'),
  ('Product Designer', 'validation', 'Outline interface priorities', 'List the most important screens and interaction patterns.', 'medium'),
  ('Education Specialist', 'validation', 'Define learning objectives', 'Clarify the educational outcome this trigger should achieve.', 'high'),
  ('Education Specialist', 'validation', 'Identify pilot audience', 'Define the first student or learning group for pilot testing.', 'medium'),
  ('Builder', 'validation', 'Review trigger mission', 'Understand the goal, scope, and desired impact of the trigger.', 'high'),
  ('Builder', 'validation', 'Introduce yourself to the squad', 'Post an introduction in the squad discussion and explain your strengths.', 'medium')
ON CONFLICT DO NOTHING;

INSERT INTO milestone_task_templates (milestone_title, trigger_stage, role_name, title, description, priority)
VALUES
  ('Prototype Built', 'validation', 'AI Engineer', 'Review prototype architecture', 'Review the prototype implementation and identify gaps before pilot readiness.', 'high'),
  ('Prototype Built', 'validation', 'Product Designer', 'Validate prototype flow', 'Review user interaction flow and identify friction points before pilot.', 'medium'),
  ('Pilot Launch', 'pilot', 'Builder', 'Prepare pilot checklist', 'Confirm readiness for pilot launch and document required steps.', 'high'),
  ('Pilot Launch', 'pilot', 'Operations Lead', 'Coordinate pilot logistics', 'Prepare logistics, support process, and stakeholder readiness for pilot execution.', 'high'),
  ('Funding Secured', 'pilot', 'Builder', 'Update execution plan', 'Revise scope and priorities based on newly secured funding.', 'medium'),
  ('Deployment', 'growth', 'Builder', 'Document deployment learnings', 'Capture rollout outcomes and identify next scale opportunities.', 'medium')
ON CONFLICT DO NOTHING;

INSERT INTO stage_milestone_templates (trigger_stage, title, description, priority)
VALUES
  ('validation', 'Problem Validated', 'Confirm the problem is real, urgent, and clearly defined.', 1),
  ('validation', 'Prototype Built', 'Develop an initial prototype or structured concept.', 2),
  ('pilot', 'Pilot Launch', 'Deploy the first working pilot with a defined audience.', 1),
  ('pilot', 'Pilot Feedback Collected', 'Gather measurable feedback from the pilot phase.', 2),
  ('growth', 'Scale Readiness', 'Prepare systems, team, and operations for broader rollout.', 1),
  ('growth', 'Expansion Plan Approved', 'Document and approve expansion plan for wider adoption.', 2),
  ('deployment', 'Deployment Complete', 'Complete live deployment into the target environment.', 1),
  ('deployment', 'Impact Review', 'Measure impact and record lessons learned.', 2)
ON CONFLICT DO NOTHING;
