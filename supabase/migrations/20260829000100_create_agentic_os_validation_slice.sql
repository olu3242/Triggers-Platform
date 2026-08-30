/*
  Agentic OS foundation and first governed validation slice.
  Additive: reuses Workflow OS, agent_registry, agent_runs, approvals, and ideas.
*/

ALTER TABLE public.ideas
  ADD COLUMN IF NOT EXISTS agentic_validation_state text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS agentic_validation_confidence numeric(5,4),
  ADD COLUMN IF NOT EXISTS agentic_last_evaluated_at timestamptz,
  ADD COLUMN IF NOT EXISTS agentic_validation_summary jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$ BEGIN
  ALTER TABLE public.ideas ADD CONSTRAINT ideas_agentic_validation_state_check
    CHECK (agentic_validation_state IN ('pending', 'validated', 'needs_evidence', 'rejected'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.agent_runs
  ADD COLUMN IF NOT EXISTS workflow_execution_id uuid REFERENCES public.workflow_executions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS correlation_id uuid,
  ADD COLUMN IF NOT EXISTS causation_id uuid REFERENCES public.domain_events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS requested_capability text,
  ADD COLUMN IF NOT EXISTS prompt_version integer,
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS attempt integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS max_attempts integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS duration_ms integer,
  ADD COLUMN IF NOT EXISTS risk_level text NOT NULL DEFAULT 'low',
  ADD COLUMN IF NOT EXISTS error_code text,
  ADD COLUMN IF NOT EXISTS error_message text;

CREATE UNIQUE INDEX IF NOT EXISTS agent_runs_idempotency_key_idx
  ON public.agent_runs(idempotency_key);
CREATE INDEX IF NOT EXISTS agent_runs_workflow_execution_idx ON public.agent_runs(workflow_execution_id, started_at DESC);
CREATE INDEX IF NOT EXISTS agent_runs_entity_idx ON public.agent_runs(entity_type, entity_id, started_at DESC);

CREATE TABLE IF NOT EXISTS public.agent_prompt_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_key text NOT NULL REFERENCES public.agent_registry(agent_key) ON UPDATE CASCADE,
  prompt_key text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  system_prompt text NOT NULL,
  instruction_prompt text NOT NULL,
  schema_version integer NOT NULL DEFAULT 1,
  active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (prompt_key, version)
);

CREATE UNIQUE INDEX IF NOT EXISTS agent_prompt_one_active_idx
  ON public.agent_prompt_versions(agent_key) WHERE active;

CREATE TABLE IF NOT EXISTS public.agent_artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_run_id uuid NOT NULL REFERENCES public.agent_runs(id) ON DELETE RESTRICT,
  workflow_execution_id uuid NOT NULL REFERENCES public.workflow_executions(id) ON DELETE RESTRICT,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  artifact_type text NOT NULL,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version > 0),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  content jsonb NOT NULL,
  source_refs jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs) = 'array'),
  lineage jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(lineage) = 'object'),
  confidence numeric(5,4),
  finalized boolean NOT NULL DEFAULT false,
  finalized_at timestamptz,
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT finalized OR finalized_at IS NOT NULL),
  UNIQUE (entity_type, entity_id, artifact_type, version)
);

CREATE TABLE IF NOT EXISTS public.artifact_edges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_artifact_id uuid NOT NULL REFERENCES public.agent_artifacts(id) ON DELETE RESTRICT,
  target_artifact_id uuid NOT NULL REFERENCES public.agent_artifacts(id) ON DELETE RESTRICT,
  relationship text NOT NULL DEFAULT 'derived_from',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source_artifact_id <> target_artifact_id),
  UNIQUE (source_artifact_id, target_artifact_id, relationship)
);

CREATE TABLE IF NOT EXISTS public.agent_policy_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_execution_id uuid NOT NULL REFERENCES public.workflow_executions(id) ON DELETE RESTRICT,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  policy_key text NOT NULL,
  policy_version integer NOT NULL DEFAULT 1,
  outcome text NOT NULL CHECK (outcome IN ('allow', 'needs_evidence', 'block', 'require_approval')),
  reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.agent_model_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_run_id uuid NOT NULL REFERENCES public.agent_runs(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  model text NOT NULL,
  usage jsonb NOT NULL DEFAULT '{}'::jsonb,
  estimated_cost_usd numeric(12,6) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.agent_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_run_id uuid REFERENCES public.agent_runs(id) ON DELETE SET NULL,
  workflow_execution_id uuid REFERENCES public.workflow_executions(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  actor_type text NOT NULL CHECK (actor_type IN ('agent', 'engine', 'human', 'system')),
  actor_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_artifacts_entity_idx ON public.agent_artifacts(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS artifact_edges_target_idx ON public.artifact_edges(target_artifact_id);
CREATE INDEX IF NOT EXISTS agent_policy_entity_idx ON public.agent_policy_decisions(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS agent_audit_execution_idx ON public.agent_audit_events(workflow_execution_id, created_at);

CREATE OR REPLACE FUNCTION public.prevent_finalized_agent_artifact_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF OLD.finalized THEN
    RAISE EXCEPTION USING ERRCODE = '55000', MESSAGE = 'Finalized agent artifacts are immutable';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS prevent_finalized_agent_artifact_mutation ON public.agent_artifacts;
CREATE TRIGGER prevent_finalized_agent_artifact_mutation
  BEFORE UPDATE OR DELETE ON public.agent_artifacts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_finalized_agent_artifact_mutation();

INSERT INTO public.agent_registry (agent_key, agent_name, agent_type, description, scope, status, config)
VALUES
('atlas-intake','Atlas','reasoning','Trigger intelligence and intake assessment.','idea-validation','active','{"engine":"TriggerIntelligenceEngine","allowed_artifacts":["TriggerAssessment.v1"],"produced_artifact":"TriggerAssessment.v1","allowed_tools":["database-read"],"required_capabilities":["read:idea","write:artifact:intake"],"risk_ceiling":"L1","approval_policy":"none","timeout_seconds":60,"retry":{"max_attempts":3},"prompt_key":"atlas.trigger-assessment","active_version":1}'::jsonb),
('evidence-research','Evidence','research','Evidence collection, contradiction retention, and provenance.','idea-validation','active','{"engine":"EvidenceEngine","allowed_artifacts":["TriggerAssessment.v1","EvidencePack.v1"],"produced_artifact":"EvidencePack.v1","allowed_tools":["database-read","web-research"],"required_capabilities":["read:idea","read:artifact:intake","network:research","write:artifact:evidence"],"risk_ceiling":"L2","approval_policy":"none","timeout_seconds":120,"retry":{"max_attempts":3},"prompt_key":"evidence.idea-research","active_version":1}'::jsonb),
('pulse-signal','Pulse','intelligence','Read-only community signal assessment.','idea-validation','active','{"engine":"CommunityIntelligenceEngine","allowed_artifacts":["TriggerAssessment.v1","CommunitySignalSnapshot.v1"],"produced_artifact":"CommunitySignalSnapshot.v1","allowed_tools":["database-read"],"required_capabilities":["read:idea","read:artifact:intake","write:artifact:pulse"],"risk_ceiling":"L1","approval_policy":"none","timeout_seconds":60,"retry":{"max_attempts":3},"prompt_key":"pulse.community-snapshot","active_version":1}'::jsonb),
('validation-judge','Validation','reasoning','Recommends validation outcomes without mutating state.','idea-validation','active','{"engine":"ValidationEngine","allowed_artifacts":["EvidencePack.v1","CommunitySignalSnapshot.v1","ValidationAssessment.v1"],"produced_artifact":"ValidationAssessment.v1","allowed_tools":["database-read"],"required_capabilities":["read:artifacts","write:artifact:validation"],"risk_ceiling":"L2","approval_policy":"engine_required","timeout_seconds":60,"retry":{"max_attempts":3},"prompt_key":"validation.idea-assessment","active_version":1}'::jsonb),
('sentinel-risk','Sentinel','governance','Cross-cutting risk and policy assessment.','governance','active','{"engine":"RiskGovernanceEngine","allowed_artifacts":["RiskAssessment.v1"],"produced_artifact":"RiskAssessment.v1","allowed_tools":["database-read"],"required_capabilities":["read:artifacts","write:artifact:risk","block:transition"],"risk_ceiling":"L3","approval_policy":"human_for_consequential","timeout_seconds":60,"retry":{"max_attempts":3},"prompt_key":"sentinel.validation-risk","active_version":1}'::jsonb),
('blueprint-solution','Blueprint','reserved','Solution design agent.','solution-design','inactive','{"engine":"SolutionDesignEngine","risk_ceiling":"L2","approval_policy":"engine_required"}'::jsonb),
('quinn-quality','Quinn','reserved','Quality gates and milestone acceptance criteria.','quality','inactive','{"engine":"QualityEngine","risk_ceiling":"L2","approval_policy":"engine_required"}'::jsonb),
('bridge-ecosystem','Bridge','reserved','Ecosystem and partner matching.','ecosystem','inactive','{"engine":"EcosystemEngine","risk_ceiling":"L2","approval_policy":"human_for_external_effects"}'::jsonb),
('piper-funding','Piper','reserved','Funding readiness recommendations.','funding','inactive','{"engine":"FundingReadinessEngine","risk_ceiling":"L3","approval_policy":"human_required"}'::jsonb),
('orion-execution','Orion','reserved','Execution planning.','execution','inactive','{"engine":"ExecutionEngine","risk_ceiling":"L3","approval_policy":"human_required"}'::jsonb),
('aurora-impact','Aurora','reserved','Impact assessment.','impact','inactive','{"engine":"ImpactEngine","risk_ceiling":"L2","approval_policy":"engine_required"}'::jsonb),
('nova-knowledge','Nova','reserved','Knowledge capture and reuse.','knowledge','inactive','{"engine":"KnowledgeEngine","risk_ceiling":"L1","approval_policy":"none"}'::jsonb),
('hermes-communications','Hermes','reserved','Governed communications preparation.','communications','inactive','{"engine":"CommunicationEngine","risk_ceiling":"L3","approval_policy":"human_for_external_effects"}'::jsonb)
ON CONFLICT (agent_key) DO UPDATE SET agent_name=EXCLUDED.agent_name, agent_type=EXCLUDED.agent_type,
  description=EXCLUDED.description, scope=EXCLUDED.scope, status=EXCLUDED.status, config=EXCLUDED.config;

INSERT INTO public.agent_prompt_versions (agent_key, prompt_key, version, system_prompt, instruction_prompt, active)
VALUES
('atlas-intake','atlas.trigger-assessment',1,'You are Atlas. Preserve the original submission and distinguish facts from assumptions.','Create a concise TriggerAssessment with evidence needs and proposed enrichment.',true),
('evidence-research','evidence.idea-research',1,'You are Evidence. Never fabricate sources; retain contradictions and provenance.','Create an EvidencePack. Use null source fields and unverified support when research is unavailable.',true),
('pulse-signal','pulse.community-snapshot',1,'You are Pulse. Analyze supplied community signals only. Never vote, rank, or alter community data.','Create a read-only CommunitySignalSnapshot and state uncertainty.',true),
('validation-judge','validation.idea-assessment',1,'You are Validation. Recommend an outcome; you have no authority to mutate Trigger state.','Assess the evidence and community snapshot against explicit validation thresholds.',true),
('sentinel-risk','sentinel.validation-risk',1,'You are Sentinel. Apply risk and governance checks; never mutate domain state.','Identify blocking risks, integrity problems, access concerns, and required human review.',true)
ON CONFLICT (prompt_key, version) DO UPDATE SET system_prompt=EXCLUDED.system_prompt,
  instruction_prompt=EXCLUDED.instruction_prompt, active=EXCLUDED.active;

CREATE OR REPLACE FUNCTION public.finalize_agentic_validation(
  p_execution_id uuid, p_idea_id uuid, p_state text, p_confidence numeric, p_decision jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_event public.domain_events%ROWTYPE; v_existing public.agent_policy_decisions%ROWTYPE; v_outcome text;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='Service-role access required';
  END IF;
  IF p_state NOT IN ('validated','needs_evidence','rejected') OR p_confidence < 0 OR p_confidence > 1 THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Invalid deterministic validation decision';
  END IF;
  SELECT e.* INTO v_event FROM public.workflow_executions w JOIN public.domain_events e ON e.id=w.event_id
    WHERE w.id=p_execution_id AND w.status='running' AND e.entity_type='idea' AND e.entity_id=p_idea_id FOR UPDATE OF w;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='55000', MESSAGE='Running idea workflow execution required'; END IF;
  SELECT * INTO v_existing FROM public.agent_policy_decisions WHERE idempotency_key='execution:'||p_execution_id||':validation-engine';
  IF FOUND THEN RETURN jsonb_build_object('duplicate',true,'state',p_state,'policy_decision_id',v_existing.id); END IF;
  IF (SELECT count(DISTINCT artifact_type) FROM public.agent_artifacts WHERE workflow_execution_id=p_execution_id AND finalized
      AND artifact_type IN ('TriggerAssessment.v1','EvidencePack.v1','CommunitySignalSnapshot.v1','ValidationAssessment.v1','RiskAssessment.v1')) <> 5 THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='All five finalized artifacts are required';
  END IF;
  IF p_state='validated' AND EXISTS (
    SELECT 1 FROM public.agent_artifacts WHERE workflow_execution_id=p_execution_id AND artifact_type='RiskAssessment.v1'
    AND finalized AND COALESCE((content->>'blocked')::boolean,false)
  ) THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Sentinel blocked validation'; END IF;
  v_outcome := CASE p_state WHEN 'validated' THEN 'allow' WHEN 'needs_evidence' THEN 'needs_evidence' ELSE 'block' END;
  INSERT INTO public.agent_policy_decisions(workflow_execution_id,entity_type,entity_id,policy_key,policy_version,outcome,reasons,inputs,idempotency_key)
  VALUES(p_execution_id,'idea',p_idea_id,'trigger-validation-policy',1,v_outcome,COALESCE(p_decision->'reasons','[]'::jsonb),p_decision,'execution:'||p_execution_id||':validation-engine')
  RETURNING * INTO v_existing;
  UPDATE public.ideas SET agentic_validation_state=p_state, agentic_validation_confidence=p_confidence,
    agentic_last_evaluated_at=now(), agentic_validation_summary=p_decision WHERE id=p_idea_id;
  PERFORM public.enqueue_domain_event(CASE p_state WHEN 'validated' THEN 'idea.agentic_validated' WHEN 'needs_evidence' THEN 'idea.agentic_needs_evidence' ELSE 'idea.agentic_rejected' END,
    v_event.actor_id,'idea',p_idea_id,p_decision,jsonb_build_object('workflow_execution_id',p_execution_id),'validation_engine',
    'execution:'||p_execution_id||':validation-transition',v_event.correlation_id,v_event.id,now());
  INSERT INTO public.agent_audit_events(workflow_execution_id,event_type,actor_type,details)
    VALUES(p_execution_id,'validation.transition_committed','engine',jsonb_build_object('state',p_state,'confidence',p_confidence,'policy_decision_id',v_existing.id));
  RETURN jsonb_build_object('ok',true,'state',p_state,'policy_decision_id',v_existing.id);
END; $$;

REVOKE ALL ON FUNCTION public.finalize_agentic_validation(uuid,uuid,text,numeric,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_agentic_validation(uuid,uuid,text,numeric,jsonb) TO service_role;

INSERT INTO public.workflow_definitions(workflow_key,version,name,description,event_type,enabled,priority,max_attempts,timeout_seconds,owner)
VALUES('agentic-trigger-validation',1,'Agentic Trigger Validation','Atlas, Evidence + Pulse, Validation, Sentinel, and deterministic ValidationEngine.','idea.submitted',true,20,3,300,'agentic-os')
ON CONFLICT(workflow_key,version) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,event_type=EXCLUDED.event_type,
  enabled=EXCLUDED.enabled,priority=EXCLUDED.priority,max_attempts=EXCLUDED.max_attempts,timeout_seconds=EXCLUDED.timeout_seconds,updated_at=now();

INSERT INTO public.workflow_actions(workflow_id,action_key,action_type,configuration,action_order,retry_policy)
SELECT id,'run-validation-slice','run_agentic_validation_slice','{"agents":["atlas-intake","evidence-research","pulse-signal","validation-judge","sentinel-risk"],"policy":"trigger-validation-policy.v1"}'::jsonb,10,
  '{"max_attempts":3,"base_delay_seconds":10,"max_delay_seconds":300}'::jsonb
FROM public.workflow_definitions WHERE workflow_key='agentic-trigger-validation' AND version=1
ON CONFLICT(workflow_id,action_key) DO UPDATE SET action_type=EXCLUDED.action_type,configuration=EXCLUDED.configuration,
  action_order=EXCLUDED.action_order,retry_policy=EXCLUDED.retry_policy;

ALTER TABLE public.agent_prompt_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artifact_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_policy_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_model_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "System can insert agent runs" ON public.agent_runs;
DROP POLICY IF EXISTS "Idea owners can view agent runs" ON public.agent_runs;
CREATE POLICY "Idea owners can view agent runs" ON public.agent_runs FOR SELECT TO authenticated USING (
  (entity_type='idea' AND EXISTS(SELECT 1 FROM public.ideas i WHERE i.id=agent_runs.entity_id AND i.submitted_by=auth.uid()))
  OR public.is_admin(auth.uid())
);
CREATE POLICY "Authenticated users can view active agent prompts" ON public.agent_prompt_versions FOR SELECT TO authenticated USING (active);
CREATE POLICY "Admins can manage agent prompts" ON public.agent_prompt_versions FOR ALL TO authenticated USING(public.is_admin(auth.uid())) WITH CHECK(public.is_admin(auth.uid()));
CREATE POLICY "Idea owners can view agent artifacts" ON public.agent_artifacts FOR SELECT TO authenticated USING (
  (entity_type='idea' AND EXISTS(SELECT 1 FROM public.ideas i WHERE i.id=agent_artifacts.entity_id AND i.submitted_by=auth.uid())) OR public.is_admin(auth.uid())
);
CREATE POLICY "Idea owners can view artifact lineage" ON public.artifact_edges FOR SELECT TO authenticated USING (
  EXISTS(SELECT 1 FROM public.agent_artifacts a JOIN public.ideas i ON i.id=a.entity_id WHERE a.id=artifact_edges.target_artifact_id AND a.entity_type='idea' AND (i.submitted_by=auth.uid() OR public.is_admin(auth.uid())))
);
CREATE POLICY "Idea owners can view agent policy decisions" ON public.agent_policy_decisions FOR SELECT TO authenticated USING (
  (entity_type='idea' AND EXISTS(SELECT 1 FROM public.ideas i WHERE i.id=agent_policy_decisions.entity_id AND i.submitted_by=auth.uid())) OR public.is_admin(auth.uid())
);
CREATE POLICY "Admins can view agent model usage" ON public.agent_model_usage FOR SELECT TO authenticated USING(public.is_admin(auth.uid()));
CREATE POLICY "Admins can view agent audit events" ON public.agent_audit_events FOR SELECT TO authenticated USING(public.is_admin(auth.uid()));

REVOKE INSERT, UPDATE, DELETE ON public.agent_runs, public.agent_artifacts, public.artifact_edges,
  public.agent_policy_decisions, public.agent_model_usage, public.agent_audit_events FROM anon, authenticated;

-- RLS does not replace SQL privileges. The worker receives only the CRUD it
-- needs; authenticated users receive read access where owner/admin RLS applies.
GRANT SELECT, INSERT, UPDATE ON public.automation_runs TO service_role;
GRANT SELECT, UPDATE ON public.domain_events, public.workflow_executions TO service_role;
GRANT SELECT ON public.workflow_definitions, public.workflow_actions, public.agent_registry,
  public.agent_prompt_versions, public.ideas TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.workflow_action_runs, public.workflow_dead_letters,
  public.agent_runs TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.agent_artifacts, public.artifact_edges TO service_role;
GRANT SELECT, INSERT ON public.agent_policy_decisions, public.agent_model_usage,
  public.agent_audit_events TO service_role;
GRANT UPDATE (agentic_validation_state, agentic_validation_confidence, agentic_last_evaluated_at,
  agentic_validation_summary) ON public.ideas TO service_role;

GRANT SELECT ON public.agent_runs, public.agent_artifacts, public.artifact_edges,
  public.agent_policy_decisions, public.agent_prompt_versions TO authenticated;
