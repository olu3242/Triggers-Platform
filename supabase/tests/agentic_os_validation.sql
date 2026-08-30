BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET search_path = public, extensions;
SELECT plan(15);

SELECT has_table('public', 'agent_artifacts', 'durable agent artifacts exist');
SELECT has_table('public', 'artifact_edges', 'normalized artifact lineage exists');
SELECT has_table('public', 'agent_prompt_versions', 'versioned prompt registry exists');
SELECT has_table('public', 'agent_policy_decisions', 'deterministic policy decisions exist');
SELECT has_table('public', 'agent_model_usage', 'model usage telemetry exists');
SELECT has_table('public', 'agent_audit_events', 'agent audit trail exists');
SELECT is((SELECT count(*)::integer FROM public.agent_registry WHERE agent_key IN (
  'atlas-intake','evidence-research','pulse-signal','validation-judge','sentinel-risk'
) AND status='active'), 5, 'five first-slice agents are active');
SELECT is((SELECT count(*)::integer FROM public.agent_registry WHERE agent_key IN (
  'blueprint-solution','quinn-quality','bridge-ecosystem','piper-funding','orion-execution','aurora-impact','nova-knowledge','hermes-communications'
) AND status='inactive'), 8, 'eight later agents are reserved');
SELECT is((SELECT count(*)::integer FROM public.agent_prompt_versions WHERE active), 5, 'each active agent has one prompt version');
SELECT ok(EXISTS(SELECT 1 FROM public.workflow_definitions WHERE workflow_key='agentic-trigger-validation' AND enabled), 'Workflow OS owns validation sequencing');
SELECT function_privs_are('public', 'finalize_agentic_validation', ARRAY['uuid','uuid','text','numeric','jsonb'], 'service_role', ARRAY['EXECUTE'], 'only service role can call ValidationEngine transition');
SELECT throws_ok(
  $$SELECT public.finalize_agentic_validation(gen_random_uuid(),gen_random_uuid(),'validated',0.9,'{}'::jsonb)$$,
  '42501', 'Service-role access required', 'unauthenticated deterministic transition is denied'
);
SELECT ok(has_table_privilege('service_role','public.automation_runs','SELECT,INSERT,UPDATE'), 'runtime can record its service-role automation envelope');
SELECT ok(has_table_privilege('service_role','public.agent_artifacts','SELECT,INSERT,UPDATE'), 'AgentRuntime can idempotently persist and inspect artifacts');
SELECT ok(has_table_privilege('authenticated','public.agent_artifacts','SELECT'), 'owner/admin artifact inspection can reach RLS');

SELECT * FROM finish();
ROLLBACK;
