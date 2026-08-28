/*
  # AI Coach and Builder Agent System

  1. New Tables
    - idea_analysis: AI Idea Coach analysis results
    - idea_suggestions: AI improvement suggestions
    - idea_templates: Starter templates for ideas
    - similar_ideas: Duplicate detection tracking
    - builder_projects: Arena projects
    - project_plans: AI-generated roadmaps
    - project_architecture: System design recommendations
    - project_tasks: Builder task assignments
    - code_generation_requests: Generated code tracking
    - builder_agent_sessions: AI Builder Agent interactions

  2. Features
    - AI Idea Coach analyzes and scores ideas
    - Provides improvement suggestions
    - Detects similar/duplicate ideas
    - AI Builder Agent creates project plans
    - Generates architecture and starter code
    - Assigns tasks to builder squad members

  3. Security
    - RLS enabled on all tables
    - Users can only view their own analysis
    - Builders can view project data
*/

-- Idea Analysis (AI Idea Coach)
CREATE TABLE IF NOT EXISTS idea_analysis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  clarity_score integer CHECK (clarity_score >= 0 AND clarity_score <= 100),
  feasibility_score integer CHECK (feasibility_score >= 0 AND feasibility_score <= 100),
  market_potential_score integer CHECK (market_potential_score >= 0 AND market_potential_score <= 100),
  innovation_score integer CHECK (innovation_score >= 0 AND innovation_score <= 100),
  builder_appeal_score integer CHECK (builder_appeal_score >= 0 AND builder_appeal_score <= 100),
  overall_score integer CHECK (overall_score >= 0 AND overall_score <= 100),
  analysis_summary text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_idea_analysis_idea_id ON idea_analysis(idea_id);
CREATE INDEX IF NOT EXISTS idx_idea_analysis_user_id ON idea_analysis(user_id);

-- Idea Suggestions
CREATE TABLE IF NOT EXISTS idea_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid REFERENCES idea_analysis(id) ON DELETE CASCADE NOT NULL,
  suggestion_type text NOT NULL,
  suggestion_text text NOT NULL,
  priority text DEFAULT 'medium',
  is_applied boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_idea_suggestions_analysis_id ON idea_suggestions(analysis_id);

-- Idea Templates
CREATE TABLE IF NOT EXISTS idea_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text,
  template_structure jsonb,
  example_ideas text[],
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_idea_templates_category ON idea_templates(category);

-- Similar Ideas Detection
CREATE TABLE IF NOT EXISTS similar_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  similar_idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL,
  similarity_score decimal(5,2),
  detected_at timestamptz DEFAULT now(),
  UNIQUE(idea_id, similar_idea_id)
);

CREATE INDEX IF NOT EXISTS idx_similar_ideas_idea_id ON similar_ideas(idea_id);
CREATE INDEX IF NOT EXISTS idx_similar_ideas_similar_id ON similar_ideas(similar_idea_id);

-- Builder Projects (Arena Projects)
CREATE TABLE IF NOT EXISTS builder_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES ideas(id) ON DELETE CASCADE NOT NULL UNIQUE,
  project_name text NOT NULL,
  description text,
  status text DEFAULT 'planning',
  github_repo_url text,
  demo_url text,
  created_at timestamptz DEFAULT now(),
  launched_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_builder_projects_idea_id ON builder_projects(idea_id);
CREATE INDEX IF NOT EXISTS idx_builder_projects_status ON builder_projects(status);

-- Project Plans (AI-generated roadmaps)
CREATE TABLE IF NOT EXISTS project_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES builder_projects(id) ON DELETE CASCADE NOT NULL,
  plan_version integer DEFAULT 1,
  phases jsonb,
  milestones jsonb,
  estimated_timeline text,
  recommended_team_size integer,
  generated_by text DEFAULT 'ai_builder_agent',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_plans_project_id ON project_plans(project_id);

-- Project Architecture
CREATE TABLE IF NOT EXISTS project_architecture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES builder_projects(id) ON DELETE CASCADE NOT NULL,
  architecture_type text,
  tech_stack jsonb,
  system_components jsonb,
  data_flow jsonb,
  deployment_strategy text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_architecture_project_id ON project_architecture(project_id);

-- Project Tasks
CREATE TABLE IF NOT EXISTS project_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES builder_projects(id) ON DELETE CASCADE NOT NULL,
  task_title text NOT NULL,
  task_description text,
  assigned_role text,
  assigned_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text DEFAULT 'pending',
  priority text DEFAULT 'medium',
  estimated_hours integer,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_tasks_project_id ON project_tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_assigned_user ON project_tasks(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_status ON project_tasks(status);

-- Code Generation Requests
CREATE TABLE IF NOT EXISTS code_generation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES builder_projects(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  request_type text NOT NULL,
  prompt text NOT NULL,
  generated_code text,
  file_path text,
  language text,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_code_generation_project_id ON code_generation_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_code_generation_user_id ON code_generation_requests(user_id);

-- Builder Agent Sessions
CREATE TABLE IF NOT EXISTS builder_agent_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES builder_projects(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_type text NOT NULL,
  conversation_history jsonb,
  actions_taken jsonb,
  created_at timestamptz DEFAULT now(),
  ended_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_builder_agent_sessions_project_id ON builder_agent_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_builder_agent_sessions_user_id ON builder_agent_sessions(user_id);

-- Insert default idea templates
INSERT INTO idea_templates (name, description, category, template_structure, example_ideas) VALUES
  (
    'Startup Idea',
    'Traditional startup concept template',
    'startup',
    '{"sections": ["problem", "solution", "target_market", "business_model", "competitive_advantage"]}'::jsonb,
    ARRAY['AI-powered CRM', 'Sustainable delivery service']
  ),
  (
    'Social Impact',
    'Non-profit or social good initiative',
    'social',
    '{"sections": ["social_problem", "proposed_solution", "communities_served", "impact_metrics", "sustainability_plan"]}'::jsonb,
    ARRAY['Clean water access platform', 'Education for refugees']
  ),
  (
    'Tech Innovation',
    'Technology-focused innovation',
    'technology',
    '{"sections": ["technical_challenge", "innovation", "implementation", "scalability", "open_source"]}'::jsonb,
    ARRAY['Blockchain voting system', 'Edge AI framework']
  ),
  (
    'Climate Solution',
    'Environmental and climate tech',
    'climate',
    '{"sections": ["environmental_issue", "solution", "carbon_impact", "scalability", "policy_alignment"]}'::jsonb,
    ARRAY['Carbon capture technology', 'Renewable energy grid']
  )
ON CONFLICT DO NOTHING;

-- RLS Policies
ALTER TABLE idea_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE similar_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE builder_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_architecture ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_generation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE builder_agent_sessions ENABLE ROW LEVEL SECURITY;

-- Idea Analysis Policies
CREATE POLICY "Users can view own idea analysis"
  ON idea_analysis FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create idea analysis"
  ON idea_analysis FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Idea Suggestions Policies
CREATE POLICY "Users can view suggestions for their analysis"
  ON idea_suggestions FOR SELECT
  TO authenticated
  USING (
    analysis_id IN (
      SELECT id FROM idea_analysis WHERE user_id = (SELECT auth.uid())
    )
  );

-- Idea Templates Policies
CREATE POLICY "Anyone can view templates"
  ON idea_templates FOR SELECT
  TO authenticated
  USING (true);

-- Similar Ideas Policies
CREATE POLICY "Users can view similar ideas"
  ON similar_ideas FOR SELECT
  TO authenticated
  USING (
    idea_id IN (
      SELECT id FROM ideas WHERE submitted_by = (SELECT auth.uid())
    )
  );

-- Builder Projects Policies
CREATE POLICY "Anyone can view builder projects"
  ON builder_projects FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Idea creators can manage their projects"
  ON builder_projects FOR ALL
  TO authenticated
  USING (
    idea_id IN (
      SELECT id FROM ideas WHERE submitted_by = (SELECT auth.uid())
    )
  );

-- Project Plans Policies
CREATE POLICY "Anyone can view project plans"
  ON project_plans FOR SELECT
  TO authenticated
  USING (true);

-- Project Architecture Policies
CREATE POLICY "Anyone can view project architecture"
  ON project_architecture FOR SELECT
  TO authenticated
  USING (true);

-- Project Tasks Policies
CREATE POLICY "Anyone can view project tasks"
  ON project_tasks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Assigned users can update their tasks"
  ON project_tasks FOR UPDATE
  TO authenticated
  USING (assigned_user_id = (SELECT auth.uid()));

-- Code Generation Policies
CREATE POLICY "Users can view own code generation requests"
  ON code_generation_requests FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create code generation requests"
  ON code_generation_requests FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Builder Agent Sessions Policies
CREATE POLICY "Users can view own agent sessions"
  ON builder_agent_sessions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create agent sessions"
  ON builder_agent_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
