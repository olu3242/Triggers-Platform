BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET search_path = public, extensions;

SELECT plan(11);

SELECT has_table('public', 'domain_events', 'domain event envelope exists');
SELECT has_table('public', 'workflow_executions', 'durable executions exist');
SELECT ok((SELECT count(*) >= 18 FROM public.workflow_definitions WHERE enabled), 'first-party workflows are seeded');

SELECT set_config('request.jwt.claim.role', 'service_role', true);
CREATE TEMP TABLE workflow_test_ids (event_id uuid, execution_id uuid, action_id uuid);

WITH event AS (
  SELECT public.enqueue_domain_event(
    'idea.submitted', NULL, 'idea', NULL,
    '{"title":"Runtime contract test"}'::jsonb, '{}'::jsonb,
    'database_test', 'test:workflow-os:idea-submitted'
  ) AS id
)
INSERT INTO workflow_test_ids (event_id)
SELECT id FROM event;

SELECT is(
  (SELECT count(*)::integer FROM public.domain_events WHERE idempotency_key = 'test:workflow-os:idea-submitted'),
  1, 'event is persisted once'
);
SELECT is(
  (SELECT count(*)::integer FROM public.workflow_executions e JOIN workflow_test_ids t ON t.event_id = e.event_id),
  2, 'matching Workflow OS executions are queued'
);
SELECT is(
  public.enqueue_domain_event(
    'idea.submitted', NULL, 'idea', NULL,
    '{"title":"Duplicate delivery"}'::jsonb, '{}'::jsonb,
    'database_test', 'test:workflow-os:idea-submitted'
  ),
  (SELECT event_id FROM workflow_test_ids), 'duplicate delivery returns the canonical event id'
);

WITH claimed AS (
  SELECT * FROM public.claim_workflow_executions('pgtap-worker', 100, 60)
), selected AS (
  SELECT c.id AS execution_id, a.id AS action_id
  FROM claimed c JOIN public.workflow_actions a ON a.workflow_id = c.workflow_id
  WHERE a.action_type <> 'run_agentic_validation_slice'
  ORDER BY a.action_order LIMIT 1
)
UPDATE workflow_test_ids t SET execution_id = s.execution_id, action_id = s.action_id FROM selected s;

SELECT is(
  (SELECT status FROM public.workflow_executions e JOIN workflow_test_ids t ON t.execution_id = e.id),
  'running', 'worker claims the execution with a lease'
);
SELECT lives_ok(
  format('SELECT public.execute_workflow_action(%L::uuid, %L::uuid)', execution_id, action_id),
  'trusted action executes transactionally'
) FROM workflow_test_ids;
SELECT is(
  (SELECT count(*)::integer FROM public.workflow_effects e JOIN workflow_test_ids t ON t.execution_id = e.execution_id),
  1, 'action effect is persisted'
);
SELECT lives_ok(
  format('SELECT public.execute_workflow_action(%L::uuid, %L::uuid)', execution_id, action_id),
  'repeated action delivery is idempotent'
) FROM workflow_test_ids;

INSERT INTO public.users (id, email, name, role, status) VALUES
  ('10000000-0000-0000-0000-000000000001', 'workflow-a@example.test', 'Workflow A', 'citizen', 'active'),
  ('10000000-0000-0000-0000-000000000004', 'workflow-d@example.test', 'Workflow D', 'citizen', 'active');
INSERT INTO public.ideas (id, title, description, category, submitted_by, status) VALUES (
  '20000000-0000-0000-0000-000000000001', 'Workflow chain fixture',
  'A durable fixture used to validate the workflow event chain.', 'civic',
  '10000000-0000-0000-0000-000000000001', 'submitted'
);
INSERT INTO public.innovation_triggers (id, idea_id, title, description, stage) VALUES (
  '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
  'Workflow Trigger', 'Workflow Trigger fixture', 'validation'
);
INSERT INTO public.squads (trigger_id, user_id, role) VALUES (
  '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Builder'
);
INSERT INTO public.milestones (id, trigger_id, title, status) VALUES (
  '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'Validated milestone', 'open'
);
UPDATE public.milestones SET status = 'completed', completed_at = now()
WHERE id = '40000000-0000-0000-0000-000000000001';
INSERT INTO public.knowledge_entries (trigger_id, title, lessons_learned) VALUES (
  '30000000-0000-0000-0000-000000000001', 'Validated learning', 'Persist evidence before amplification.'
);
INSERT INTO public.approval_requests (entity_type, entity_id, approval_type, status, requested_by, reviewed_by) VALUES (
  'success_story', '40000000-0000-0000-0000-000000000001', 'evidence_review', 'approved',
  '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'
);
INSERT INTO public.social_share_logs (idea_id, user_id, channel_key, share_type, share_status) VALUES (
  '20000000-0000-0000-0000-000000000001', NULL,
  'linkedin', 'success_story', 'shared'
);
INSERT INTO public.referrals (referrer_id, referred_user) VALUES (
  '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004'
);

SELECT is(
  (SELECT count(DISTINCT event_type)::integer FROM public.domain_events
    WHERE event_type IN ('squad.member_joined', 'milestone.completed', 'knowledge.published',
      'success_story.approved', 'share.recorded', 'referral.activated')),
  6, 'execution-to-knowledge-to-share-to-referral event chain is durable'
);

SELECT * FROM finish();
ROLLBACK;
