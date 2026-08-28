/*
  # Workflow OS runtime foundation

  Replaces the generic workflow tables intentionally removed in 20260314223306
  with a domain-event runtime designed for the innovation platform. Existing
  scheduled_jobs, automation_runs, reminders, notification preferences, agents,
  social propagation, referrals, and domain Edge Functions remain reusable.
*/

CREATE TABLE IF NOT EXISTS public.domain_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  available_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  correlation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  causation_id uuid REFERENCES public.domain_events(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text NOT NULL DEFAULT 'database',
  schema_version integer NOT NULL DEFAULT 1,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'accepted'
    CHECK (status IN ('accepted', 'queued', 'processed', 'failed')),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(trim(event_type)) > 0),
  CHECK (length(trim(entity_type)) > 0),
  CHECK (schema_version > 0)
);

CREATE TABLE IF NOT EXISTS public.workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_key text NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  name text NOT NULL,
  description text,
  event_type text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 100,
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  cooldown_seconds integer NOT NULL DEFAULT 0 CHECK (cooldown_seconds >= 0),
  max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 20),
  timeout_seconds integer NOT NULL DEFAULT 30 CHECK (timeout_seconds BETWEEN 1 AND 900),
  owner text NOT NULL DEFAULT 'platform',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workflow_key, version)
);

CREATE TABLE IF NOT EXISTS public.workflow_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
  action_key text NOT NULL,
  action_type text NOT NULL,
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  action_order integer NOT NULL DEFAULT 0,
  retry_policy jsonb NOT NULL DEFAULT '{"max_attempts":3,"base_delay_seconds":5,"max_delay_seconds":300}'::jsonb,
  delay_seconds integer NOT NULL DEFAULT 0 CHECK (delay_seconds >= 0),
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workflow_id, action_key),
  UNIQUE (workflow_id, action_order)
);

CREATE TABLE IF NOT EXISTS public.workflow_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflow_definitions(id),
  workflow_version integer NOT NULL,
  event_id uuid NOT NULL REFERENCES public.domain_events(id) ON DELETE CASCADE,
  correlation_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'succeeded', 'retrying', 'failed', 'dead_letter', 'cancelled')),
  current_action integer NOT NULL DEFAULT 0,
  attempt integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_owner text,
  lease_expires_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  duration_ms integer,
  error_code text,
  error_message text,
  dry_run boolean NOT NULL DEFAULT false,
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workflow_id, event_id, dry_run)
);

CREATE TABLE IF NOT EXISTS public.workflow_action_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL REFERENCES public.workflow_executions(id) ON DELETE CASCADE,
  action_id uuid NOT NULL REFERENCES public.workflow_actions(id),
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'succeeded', 'retrying', 'failed', 'skipped', 'cancelled')),
  attempt integer NOT NULL DEFAULT 0,
  idempotency_key text NOT NULL UNIQUE,
  available_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz,
  duration_ms integer,
  output jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_code text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (execution_id, action_id)
);

CREATE TABLE IF NOT EXISTS public.workflow_dead_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL UNIQUE REFERENCES public.workflow_executions(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.domain_events(id) ON DELETE CASCADE,
  workflow_id uuid NOT NULL REFERENCES public.workflow_definitions(id),
  correlation_id uuid NOT NULL,
  attempts integer NOT NULL,
  error_code text,
  error_message text,
  failure_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  replayed_at timestamptz,
  replayed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_effects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL REFERENCES public.workflow_executions(id) ON DELETE CASCADE,
  action_id uuid NOT NULL REFERENCES public.workflow_actions(id),
  effect_type text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  entity_type text,
  entity_id uuid,
  recipient_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.growth_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name text NOT NULL,
  actor_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  entity_type text,
  entity_id uuid,
  source text NOT NULL DEFAULT 'workflow_os',
  attribution_id text,
  correlation_id uuid,
  properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.next_best_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  entity_type text,
  entity_id uuid,
  action_key text NOT NULL,
  title text NOT NULL,
  reason text NOT NULL,
  action_url text,
  priority integer NOT NULL DEFAULT 100,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dismissed', 'expired')),
  correlation_id uuid,
  expires_at timestamptz,
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_key text NOT NULL,
  recipient_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  channel text NOT NULL,
  window_started_at timestamptz NOT NULL,
  window_seconds integer NOT NULL,
  event_count integer NOT NULL DEFAULT 0,
  UNIQUE (scope_key, recipient_id, channel, window_started_at)
);

CREATE INDEX IF NOT EXISTS idx_domain_events_type_available ON public.domain_events(event_type, available_at);
CREATE INDEX IF NOT EXISTS idx_domain_events_correlation ON public.domain_events(correlation_id);
CREATE INDEX IF NOT EXISTS idx_domain_events_entity ON public.domain_events(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_workflow_definitions_event ON public.workflow_definitions(event_type, enabled, priority);
CREATE INDEX IF NOT EXISTS idx_workflow_actions_order ON public.workflow_actions(workflow_id, action_order);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_claim ON public.workflow_executions(status, available_at, lease_expires_at);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_correlation ON public.workflow_executions(correlation_id);
CREATE INDEX IF NOT EXISTS idx_workflow_action_runs_execution ON public.workflow_action_runs(execution_id, status);
CREATE INDEX IF NOT EXISTS idx_growth_events_name_time ON public.growth_events(event_name, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_next_best_actions_user ON public.next_best_actions(user_id, status, priority);

ALTER TABLE public.domain_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_action_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_dead_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_effects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.next_best_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins inspect domain events" ON public.domain_events FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect workflow definitions" ON public.workflow_definitions FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect workflow actions" ON public.workflow_actions FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect workflow executions" ON public.workflow_executions FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect workflow action runs" ON public.workflow_action_runs FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect dead letters" ON public.workflow_dead_letters FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect workflow effects" ON public.workflow_effects FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Admins inspect growth events" ON public.growth_events FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));
CREATE POLICY "Users view own next best actions" ON public.next_best_actions FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users update own next best actions" ON public.next_best_actions FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.enqueue_domain_event(
  p_event_type text,
  p_actor_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_payload jsonb,
  p_metadata jsonb,
  p_source text,
  p_idempotency_key text,
  p_correlation_id uuid DEFAULT NULL,
  p_causation_id uuid DEFAULT NULL,
  p_available_at timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_id uuid;
  v_correlation_id uuid := COALESCE(p_correlation_id, gen_random_uuid());
BEGIN
  IF trim(COALESCE(p_event_type, '')) = '' OR trim(COALESCE(p_idempotency_key, '')) = '' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'event_type and idempotency_key are required';
  END IF;

  INSERT INTO public.domain_events (
    event_type, occurred_at, available_at, actor_id, entity_type, entity_id,
    correlation_id, causation_id, payload, metadata, source, idempotency_key, status
  ) VALUES (
    p_event_type, now(), COALESCE(p_available_at, now()), p_actor_id, p_entity_type, p_entity_id,
    v_correlation_id, p_causation_id, COALESCE(p_payload, '{}'::jsonb),
    COALESCE(p_metadata, '{}'::jsonb), COALESCE(NULLIF(p_source, ''), 'database'),
    p_idempotency_key, 'accepted'
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_event_id;

  IF v_event_id IS NULL THEN
    SELECT id INTO v_event_id FROM public.domain_events WHERE idempotency_key = p_idempotency_key;
    RETURN v_event_id;
  END IF;

  INSERT INTO public.workflow_executions (
    workflow_id, workflow_version, event_id, correlation_id, status,
    max_attempts, available_at
  )
  SELECT DISTINCT ON (w.workflow_key)
    w.id, w.version, v_event_id, v_correlation_id, 'queued', w.max_attempts,
    COALESCE(p_available_at, now())
  FROM public.workflow_definitions w
  WHERE w.enabled = true AND w.event_type = p_event_type
    AND (
      w.cooldown_seconds = 0 OR NOT EXISTS (
        SELECT 1
        FROM public.workflow_executions prior_execution
        JOIN public.domain_events prior_event ON prior_event.id = prior_execution.event_id
        WHERE prior_execution.workflow_id = w.id
          AND prior_event.entity_type IS NOT DISTINCT FROM p_entity_type
          AND prior_event.entity_id IS NOT DISTINCT FROM p_entity_id
          AND prior_execution.created_at > now() - make_interval(secs => w.cooldown_seconds)
      )
    )
  ORDER BY w.workflow_key, w.version DESC
  ON CONFLICT (workflow_id, event_id, dry_run) DO NOTHING;

  UPDATE public.domain_events
  SET status = CASE WHEN EXISTS (
    SELECT 1 FROM public.workflow_executions e WHERE e.event_id = v_event_id
  ) THEN 'queued' ELSE 'processed' END,
      processed_at = CASE WHEN NOT EXISTS (
        SELECT 1 FROM public.workflow_executions e WHERE e.event_id = v_event_id
      ) THEN now() ELSE NULL END
  WHERE id = v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_domain_event(text, uuid, text, uuid, jsonb, jsonb, text, text, uuid, uuid, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_domain_event(text, uuid, text, uuid, jsonb, jsonb, text, text, uuid, uuid, timestamptz)
  TO service_role;

CREATE OR REPLACE FUNCTION public.claim_workflow_executions(
  p_worker_id text,
  p_limit integer DEFAULT 20,
  p_lease_seconds integer DEFAULT 60
)
RETURNS SETOF public.workflow_executions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Service-role access required';
  END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT e.id
    FROM public.workflow_executions e
    JOIN public.domain_events d ON d.id = e.event_id
    WHERE e.status IN ('queued', 'retrying')
      AND e.available_at <= now()
      AND d.available_at <= now()
      AND (e.lease_expires_at IS NULL OR e.lease_expires_at < now())
    ORDER BY e.available_at, e.created_at
    FOR UPDATE OF e SKIP LOCKED
    LIMIT LEAST(GREATEST(p_limit, 1), 100)
  )
  UPDATE public.workflow_executions e
  SET status = 'running',
      attempt = e.attempt + 1,
      lease_owner = p_worker_id,
      lease_expires_at = now() + make_interval(secs => LEAST(GREATEST(p_lease_seconds, 10), 900)),
      started_at = COALESCE(e.started_at, now()),
      updated_at = now()
  FROM candidates c
  WHERE e.id = c.id
  RETURNING e.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_workflow_executions(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_workflow_executions(text, integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.execute_workflow_action(
  p_execution_id uuid,
  p_action_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_execution public.workflow_executions%ROWTYPE;
  v_action public.workflow_actions%ROWTYPE;
  v_event public.domain_events%ROWTYPE;
  v_effect_key text := 'execution:' || p_execution_id || ':action:' || p_action_id;
  v_recipient uuid;
  v_child_event uuid;
  v_entity_id uuid;
  v_preference_enabled boolean := true;
  v_window_started_at timestamptz;
  v_window_seconds integer;
  v_rate_limit integer;
  v_current_count integer;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Service-role access required';
  END IF;

  SELECT * INTO v_execution FROM public.workflow_executions WHERE id = p_execution_id FOR UPDATE;
  IF NOT FOUND OR v_execution.status <> 'running' THEN
    RAISE EXCEPTION USING ERRCODE = '55000', MESSAGE = 'Execution is not running';
  END IF;
  SELECT * INTO v_action FROM public.workflow_actions WHERE id = p_action_id AND workflow_id = v_execution.workflow_id;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Workflow action not found'; END IF;
  SELECT * INTO v_event FROM public.domain_events WHERE id = v_execution.event_id;

  IF v_execution.dry_run THEN
    RETURN jsonb_build_object('dry_run', true, 'action_type', v_action.action_type,
      'configuration', v_action.configuration);
  END IF;

  INSERT INTO public.workflow_effects (
    execution_id, action_id, effect_type, idempotency_key, entity_type, entity_id, payload
  ) VALUES (
    p_execution_id, p_action_id, v_action.action_type, v_effect_key,
    v_event.entity_type, v_event.entity_id, v_action.configuration
  )
  ON CONFLICT (idempotency_key) DO NOTHING;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('duplicate', true, 'idempotency_key', v_effect_key);
  END IF;

  IF v_action.action_type = 'record_growth_event' THEN
    INSERT INTO public.growth_events (
      event_name, actor_id, entity_type, entity_id, source, correlation_id,
      properties, occurred_at, idempotency_key
    ) VALUES (
      COALESCE(v_action.configuration->>'event_name', v_event.event_type),
      v_event.actor_id, v_event.entity_type, v_event.entity_id, 'workflow_os',
      v_event.correlation_id, v_event.payload || v_action.configuration,
      now(), v_effect_key
    ) ON CONFLICT (idempotency_key) DO NOTHING;

  ELSIF v_action.action_type = 'create_activity' THEN
    INSERT INTO public.activity_feed (type, entity_id, user_id, message, metadata)
    VALUES (
      COALESCE(v_action.configuration->>'type', v_event.event_type),
      v_event.entity_id,
      v_event.actor_id,
      COALESCE(v_action.configuration->>'message', v_event.event_type),
      jsonb_build_object('correlation_id', v_event.correlation_id, 'workflow_execution_id', p_execution_id)
    );

  ELSIF v_action.action_type IN (
    'set_next_best_action',
    'set_entity_owner_next_action',
    'set_entity_owner_next_action_if_zero_engagement'
  ) THEN
    v_recipient := v_event.actor_id;
    IF v_action.action_type IN ('set_entity_owner_next_action', 'set_entity_owner_next_action_if_zero_engagement') THEN
      IF v_event.entity_type = 'idea' THEN
        SELECT submitted_by INTO v_recipient FROM public.ideas WHERE id = v_event.entity_id;
      ELSIF v_event.entity_type = 'prime_time_event' THEN
        SELECT i.submitted_by INTO v_recipient
        FROM public.prime_time_events p JOIN public.ideas i ON i.id = p.idea_id
        WHERE p.id = v_event.entity_id;
      END IF;
    END IF;
    IF v_action.action_type = 'set_entity_owner_next_action_if_zero_engagement'
      AND EXISTS (SELECT 1 FROM public.trigger_votes WHERE idea_id = v_event.entity_id) THEN
      v_recipient := NULL;
    END IF;
    IF v_recipient IS NOT NULL THEN
      INSERT INTO public.next_best_actions (
        user_id, entity_type, entity_id, action_key, title, reason, action_url,
        priority, correlation_id, expires_at, idempotency_key
      ) VALUES (
        v_recipient, v_event.entity_type, v_event.entity_id,
        COALESCE(v_action.configuration->>'action_key', v_action.action_key),
        COALESCE(v_action.configuration->>'title', 'Recommended next action'),
        COALESCE(v_action.configuration->>'reason', 'This action follows recent meaningful activity.'),
        v_action.configuration->>'action_url',
        COALESCE((v_action.configuration->>'priority')::integer, 100),
        v_event.correlation_id,
        CASE WHEN v_action.configuration ? 'expires_in_seconds'
          THEN now() + make_interval(secs => (v_action.configuration->>'expires_in_seconds')::integer)
          ELSE NULL END,
        v_effect_key
      ) ON CONFLICT (idempotency_key) DO NOTHING;
    END IF;

  ELSIF v_action.action_type = 'schedule_event' THEN
    v_child_event := public.enqueue_domain_event(
      v_action.configuration->>'event_type', v_event.actor_id,
      v_event.entity_type, v_event.entity_id, v_event.payload,
      v_event.metadata || jsonb_build_object('scheduled_by_execution', p_execution_id),
      'workflow_os', v_effect_key || ':event', v_event.correlation_id, v_event.id,
      now() + make_interval(secs => v_action.delay_seconds)
    );

  ELSIF v_action.action_type = 'create_reminder' THEN
    v_recipient := v_event.actor_id;
    INSERT INTO public.reminders (
      reminder_type, entity_type, entity_id, user_id, title, message,
      due_at, status, priority
    ) SELECT
      COALESCE(v_action.configuration->>'reminder_type', 'workflow_follow_up'),
      v_event.entity_type, v_event.entity_id, v_recipient,
      COALESCE(v_action.configuration->>'title', 'Workflow follow-up'),
      v_action.configuration->>'message',
      now() + make_interval(secs => v_action.delay_seconds), 'pending',
      COALESCE(v_action.configuration->>'priority', 'medium')
    WHERE v_recipient IS NOT NULL;

  ELSIF v_action.action_type = 'create_agent_task' THEN
    INSERT INTO public.agent_tasks (
      agent_key, entity_type, entity_id, task_type, status, priority, payload, scheduled_at
    ) VALUES (
      COALESCE(v_action.configuration->>'agent_key', 'workflow-operator'),
      v_event.entity_type, v_event.entity_id,
      COALESCE(v_action.configuration->>'task_type', v_event.event_type),
      'pending', COALESCE(v_action.configuration->>'priority', 'medium'),
      v_event.payload || jsonb_build_object(
        'correlation_id', v_event.correlation_id,
        'workflow_execution_id', p_execution_id
      ),
      now() + make_interval(secs => v_action.delay_seconds)
    );

  ELSIF v_action.action_type = 'create_notification' THEN
    v_recipient := COALESCE((v_action.configuration->>'recipient_id')::uuid, v_event.actor_id);
    IF v_action.configuration->>'recipient' = 'entity_owner' AND v_event.entity_type = 'idea' THEN
      SELECT submitted_by INTO v_recipient FROM public.ideas WHERE id = v_event.entity_id;
    END IF;

    SELECT CASE COALESCE(v_action.configuration->>'preference_key', '')
      WHEN 'email_idea_updates' THEN p.email_idea_updates
      WHEN 'email_trigger_alerts' THEN p.email_trigger_alerts
      WHEN 'email_squad_invites' THEN p.email_squad_invites
      WHEN 'email_funding_updates' THEN p.email_funding_updates
      WHEN 'email_governance_votes' THEN p.email_governance_votes
      WHEN 'email_weekly_digest' THEN p.email_weekly_digest
      ELSE true
    END INTO v_preference_enabled
    FROM public.notification_preferences p WHERE p.user_id = v_recipient;
    v_preference_enabled := COALESCE(v_preference_enabled, true);
    v_window_seconds := LEAST(GREATEST(COALESCE((v_action.configuration->>'window_seconds')::integer, 3600), 60), 86400);
    v_rate_limit := LEAST(GREATEST(COALESCE((v_action.configuration->>'max_per_window')::integer, 3), 1), 100);
    v_window_started_at := to_timestamp(floor(extract(epoch FROM now()) / v_window_seconds) * v_window_seconds);

    IF v_recipient IS NOT NULL AND v_preference_enabled THEN
      INSERT INTO public.workflow_rate_limits (
        scope_key, recipient_id, channel, window_started_at, window_seconds, event_count
      ) VALUES (
        COALESCE(v_action.configuration->>'scope_key', v_action.action_key), v_recipient,
        COALESCE(v_action.configuration->>'channel', 'in_app'), v_window_started_at, v_window_seconds, 1
      )
      ON CONFLICT (scope_key, recipient_id, channel, window_started_at)
      DO UPDATE SET event_count = public.workflow_rate_limits.event_count + 1
      RETURNING event_count INTO v_current_count;

      IF v_current_count <= v_rate_limit THEN
        INSERT INTO public.notifications (user_id, message, read)
        VALUES (v_recipient, COALESCE(v_action.configuration->>'message', 'You have a new workflow update.'), false);
        UPDATE public.workflow_effects SET recipient_id = v_recipient WHERE idempotency_key = v_effect_key;
      END IF;
    END IF;

  ELSE
    RAISE EXCEPTION USING ERRCODE = '0A000',
      MESSAGE = 'Unsupported workflow action type: ' || v_action.action_type;
  END IF;

  SELECT COALESCE(v_event.entity_id, v_child_event) INTO v_entity_id;
  RETURN jsonb_build_object(
    'ok', true, 'action_type', v_action.action_type,
    'effect_key', v_effect_key, 'entity_id', v_entity_id,
    'child_event_id', v_child_event
  );
END;
$$;

REVOKE ALL ON FUNCTION public.execute_workflow_action(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.execute_workflow_action(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.set_workflow_enabled(p_workflow_id uuid, p_enabled boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Admin access required';
  END IF;
  UPDATE public.workflow_definitions
  SET enabled = p_enabled, updated_at = now()
  WHERE id = p_workflow_id;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_workflow_execution(p_execution_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_id uuid;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Admin access required';
  END IF;
  UPDATE public.workflow_executions
  SET status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(), completed_at = now(), updated_at = now()
  WHERE id = p_execution_id AND status IN ('queued', 'running', 'retrying');
  IF FOUND THEN
    SELECT event_id INTO v_event_id FROM public.workflow_executions WHERE id = p_execution_id;
    UPDATE public.domain_events d SET status = 'processed', processed_at = now()
    WHERE d.id = v_event_id AND NOT EXISTS (
      SELECT 1 FROM public.workflow_executions e
      WHERE e.event_id = d.id AND e.status IN ('queued', 'running', 'retrying')
    );
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.replay_workflow_execution(p_execution_id uuid, p_dry_run boolean DEFAULT false)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_old public.workflow_executions%ROWTYPE;
  v_new_id uuid;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Admin access required';
  END IF;
  SELECT * INTO v_old FROM public.workflow_executions WHERE id = p_execution_id;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Execution not found'; END IF;

  INSERT INTO public.workflow_executions (
    workflow_id, workflow_version, event_id, correlation_id, status,
    max_attempts, available_at, dry_run
  ) VALUES (
    v_old.workflow_id, v_old.workflow_version, v_old.event_id, v_old.correlation_id,
    'queued', v_old.max_attempts, now(), p_dry_run
  )
  ON CONFLICT (workflow_id, event_id, dry_run) DO UPDATE SET
    status = 'queued', attempt = 0, current_action = 0, available_at = now(),
    lease_owner = NULL, lease_expires_at = NULL, completed_at = NULL,
    error_code = NULL, error_message = NULL, updated_at = now()
  RETURNING id INTO v_new_id;

  UPDATE public.workflow_dead_letters
  SET replayed_at = now(), replayed_by = auth.uid()
  WHERE execution_id = p_execution_id;
  UPDATE public.domain_events SET status = 'queued', processed_at = NULL WHERE id = v_old.event_id;
  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_workflow_execution(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.replay_workflow_execution(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_workflow_enabled(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_workflow_execution(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replay_workflow_execution(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_workflow_enabled(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.emit_idea_submitted_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.enqueue_domain_event(
    'idea.submitted', NEW.submitted_by, 'idea', NEW.id,
    jsonb_build_object('title', NEW.title, 'category', NEW.category, 'status', NEW.status),
    '{}'::jsonb, 'ideas.trigger', 'idea:' || NEW.id || ':submitted'
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.emit_ordinary_vote_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.idea_id IS NOT NULL THEN
    PERFORM public.enqueue_domain_event(
      CASE WHEN NEW.vote_type = 'upward' THEN 'vote.upward_cast' ELSE 'vote.try_again_cast' END,
      NEW.user_id, 'idea', NEW.idea_id,
      jsonb_build_object('vote_id', NEW.id, 'vote_type', NEW.vote_type),
      '{}'::jsonb, 'trigger_votes.trigger', 'trigger_vote:' || NEW.id || ':cast'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.emit_idea_lifecycle_events()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.momentum_score IS DISTINCT FROM OLD.momentum_score THEN
    PERFORM public.enqueue_domain_event(
      'idea.momentum_changed', NEW.submitted_by, 'idea', NEW.id,
      jsonb_build_object('previous', OLD.momentum_score, 'current', NEW.momentum_score,
        'upward', NEW.upward_triggers, 'try_again', NEW.try_again_triggers),
      '{}'::jsonb, 'ideas.trigger',
      'idea:' || NEW.id || ':momentum:' || COALESCE(NEW.upward_triggers, 0) || ':' || COALESCE(NEW.try_again_triggers, 0)
    );
  END IF;
  IF NEW.status = 'triggered' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.enqueue_domain_event(
      'idea.triggered', NEW.submitted_by, 'idea', NEW.id,
      jsonb_build_object('momentum_score', NEW.momentum_score, 'impact_score', NEW.impact_score),
      '{}'::jsonb, 'ideas.trigger', 'idea:' || NEW.id || ':triggered'
    );
  END IF;
  IF NEW.conviction_score IS DISTINCT FROM OLD.conviction_score THEN
    PERFORM public.enqueue_domain_event(
      'conviction.changed', NEW.submitted_by, 'idea', NEW.id,
      jsonb_build_object('previous', OLD.conviction_score, 'current', NEW.conviction_score),
      '{}'::jsonb, 'ideas.trigger', 'idea:' || NEW.id || ':conviction:' || NEW.conviction_score
    );
  END IF;
  IF NEW.is_double_triggered = true AND OLD.is_double_triggered IS DISTINCT FROM NEW.is_double_triggered THEN
    PERFORM public.enqueue_domain_event(
      'idea.double_triggered', NEW.submitted_by, 'idea', NEW.id,
      jsonb_build_object('conviction_score', NEW.conviction_score, 'double_trigger_at', NEW.double_trigger_at),
      '{}'::jsonb, 'ideas.trigger', 'idea:' || NEW.id || ':double_triggered'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.emit_prime_time_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid;
  v_event_type text;
BEGIN
  SELECT submitted_by INTO v_actor FROM public.ideas WHERE id = NEW.idea_id;
  v_event_type := CASE
    WHEN TG_OP = 'INSERT' THEN 'prime_time.scheduled'
    WHEN NEW.status = 'live' AND OLD.status IS DISTINCT FROM NEW.status THEN 'prime_time.started'
    WHEN NEW.status IN ('completed', 'ended') AND OLD.status IS DISTINCT FROM NEW.status THEN 'prime_time.completed'
    ELSE NULL
  END;
  IF v_event_type IS NOT NULL THEN
    PERFORM public.enqueue_domain_event(
      v_event_type, v_actor, 'prime_time_event', NEW.id,
      jsonb_build_object('idea_id', NEW.idea_id, 'status', NEW.status, 'scheduled_at', NEW.scheduled_at),
      '{}'::jsonb, 'prime_time_events.trigger', 'prime_time:' || NEW.id || ':' || v_event_type,
      NULL, NULL,
      CASE WHEN v_event_type = 'prime_time.scheduled'
        THEN GREATEST(now(), NEW.scheduled_at - interval '1 hour') ELSE now() END
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.emit_workflow_domain_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid;
  v_event_type text;
  v_entity_type text := TG_TABLE_NAME;
  v_entity_id uuid := NEW.id;
  v_payload jsonb := to_jsonb(NEW);
BEGIN
  CASE TG_TABLE_NAME
    WHEN 'squads' THEN
      v_actor := NEW.user_id;
      v_event_type := 'squad.member_joined';
      v_entity_type := 'trigger';
      v_entity_id := NEW.trigger_id;
    WHEN 'milestones' THEN
      SELECT i.submitted_by INTO v_actor
      FROM public.innovation_triggers t JOIN public.ideas i ON i.id = t.idea_id
      WHERE t.id = NEW.trigger_id;
      v_event_type := CASE
        WHEN TG_OP = 'INSERT' THEN 'milestone.created'
        WHEN NEW.status IN ('completed', 'done') AND OLD.status IS DISTINCT FROM NEW.status THEN 'milestone.completed'
        ELSE 'milestone.updated' END;
      v_entity_type := 'milestone';
    WHEN 'knowledge_entries' THEN
      SELECT i.submitted_by INTO v_actor
      FROM public.innovation_triggers t JOIN public.ideas i ON i.id = t.idea_id
      WHERE t.id = NEW.trigger_id;
      v_event_type := 'knowledge.published';
      v_entity_type := 'knowledge_entry';
    WHEN 'social_share_logs' THEN
      v_actor := NEW.user_id;
      v_event_type := 'share.recorded';
      v_entity_type := 'idea';
      v_entity_id := NEW.idea_id;
    WHEN 'referrals' THEN
      v_actor := NEW.referrer_id;
      v_event_type := CASE WHEN NEW.referred_user IS NULL THEN 'referral.created' ELSE 'referral.activated' END;
      v_entity_type := 'referral';
    WHEN 'invites' THEN
      v_actor := NEW.sender_id;
      v_event_type := CASE WHEN NEW.status = 'accepted' THEN 'invite.accepted' ELSE 'invite.created' END;
      v_entity_type := 'invite';
    WHEN 'approval_requests' THEN
      v_actor := COALESCE(NEW.reviewed_by, NEW.requested_by);
      IF NEW.entity_type = 'success_story' AND NEW.status = 'approved' THEN
        v_event_type := 'success_story.approved';
        v_entity_type := 'success_story';
        v_entity_id := NEW.entity_id;
      END IF;
  END CASE;

  IF v_event_type IS NOT NULL THEN
    PERFORM public.enqueue_domain_event(
      v_event_type, v_actor, v_entity_type, v_entity_id, v_payload,
      jsonb_build_object('table', TG_TABLE_NAME, 'operation', TG_OP),
      TG_TABLE_NAME || '.trigger',
      TG_TABLE_NAME || ':' || NEW.id || ':' || v_event_type || ':' ||
        CASE WHEN TG_OP = 'UPDATE' THEN txid_current()::text ELSE 'created' END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS workflow_event_idea_submitted ON public.ideas;
CREATE TRIGGER workflow_event_idea_submitted AFTER INSERT ON public.ideas
  FOR EACH ROW EXECUTE FUNCTION public.emit_idea_submitted_event();
DROP TRIGGER IF EXISTS workflow_event_ordinary_vote ON public.trigger_votes;
CREATE TRIGGER workflow_event_ordinary_vote AFTER INSERT ON public.trigger_votes
  FOR EACH ROW EXECUTE FUNCTION public.emit_ordinary_vote_event();
DROP TRIGGER IF EXISTS workflow_event_idea_lifecycle ON public.ideas;
CREATE TRIGGER workflow_event_idea_lifecycle
  AFTER UPDATE OF momentum_score, status, conviction_score, is_double_triggered ON public.ideas
  FOR EACH ROW EXECUTE FUNCTION public.emit_idea_lifecycle_events();
DROP TRIGGER IF EXISTS workflow_event_prime_time ON public.prime_time_events;
CREATE TRIGGER workflow_event_prime_time AFTER INSERT OR UPDATE OF status ON public.prime_time_events
  FOR EACH ROW EXECUTE FUNCTION public.emit_prime_time_event();
DROP TRIGGER IF EXISTS workflow_event_squad_joined ON public.squads;
CREATE TRIGGER workflow_event_squad_joined AFTER INSERT ON public.squads
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_milestone ON public.milestones;
CREATE TRIGGER workflow_event_milestone AFTER INSERT OR UPDATE OF status ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_knowledge_published ON public.knowledge_entries;
CREATE TRIGGER workflow_event_knowledge_published AFTER INSERT ON public.knowledge_entries
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_social_share ON public.social_share_logs;
CREATE TRIGGER workflow_event_social_share AFTER INSERT ON public.social_share_logs
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_referral ON public.referrals;
CREATE TRIGGER workflow_event_referral AFTER INSERT OR UPDATE OF referred_user ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_invite ON public.invites;
CREATE TRIGGER workflow_event_invite AFTER INSERT OR UPDATE OF status ON public.invites
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();
DROP TRIGGER IF EXISTS workflow_event_success_story_approval ON public.approval_requests;
CREATE TRIGGER workflow_event_success_story_approval AFTER INSERT OR UPDATE OF status ON public.approval_requests
  FOR EACH ROW EXECUTE FUNCTION public.emit_workflow_domain_event();

-- Declarative first-party workflows. Actions are interpreted by the trusted
-- workflow-runtime worker and are safe, idempotent internal effects only.
INSERT INTO public.workflow_definitions
  (workflow_key, version, name, description, event_type, priority, cooldown_seconds, max_attempts)
VALUES
  ('new-idea-discovery', 1, 'New idea discovery', 'Record discovery metrics and guide the creator.', 'idea.submitted', 10, 0, 5),
  ('zero-engagement-rescue', 1, 'Zero engagement rescue', 'Offer useful refinement and discovery guidance after 24 hours.', 'idea.engagement_check_due', 20, 86400, 3),
  ('ordinary-upward-vote', 1, 'Upward vote activity', 'Record a meaningful ordinary vote.', 'vote.upward_cast', 10, 0, 5),
  ('try-again-refinement', 1, 'Try Again refinement loop', 'Treat Try Again as an improvement signal.', 'vote.try_again_cast', 10, 3600, 5),
  ('momentum-progression', 1, 'Momentum progression', 'Record momentum changes and recommend creator actions.', 'idea.momentum_changed', 20, 900, 5),
  ('conviction-acceleration', 1, 'Conviction acceleration', 'Record deeper commitment without conflating ordinary momentum.', 'conviction.changed', 20, 900, 5),
  ('trigger-squad-readiness', 1, 'Trigger squad readiness', 'Create an authorized squad-readiness recommendation.', 'idea.triggered', 10, 0, 5),
  ('double-trigger-prime-time', 1, 'Double Trigger follow-through', 'Trace the protected transition and Prime Time next step.', 'idea.double_triggered', 5, 0, 5),
  ('prime-time-scheduled', 1, 'Prime Time preparation', 'Create preparation guidance and T-60/T-30/T-10 reminders.', 'prime_time.scheduled', 10, 0, 5),
  ('prime-time-completed', 1, 'Prime Time follow-through', 'Record completion and recommend concrete follow-through.', 'prime_time.completed', 10, 0, 5),
  ('squad-member-onboarding', 1, 'Squad member onboarding', 'Record a meaningful join and guide the new member.', 'squad.member_joined', 10, 0, 5),
  ('milestone-created', 1, 'Milestone planning', 'Record milestone creation and prompt clear ownership.', 'milestone.created', 20, 0, 5),
  ('milestone-completed', 1, 'Milestone learning loop', 'Turn completed work into reusable evidence and knowledge.', 'milestone.completed', 10, 0, 5),
  ('knowledge-published', 1, 'Knowledge reuse', 'Measure published knowledge and support responsible reuse.', 'knowledge.published', 20, 0, 5),
  ('responsible-share', 1, 'Responsible sharing', 'Measure explicit user-initiated sharing without automated posting.', 'share.recorded', 30, 0, 5),
  ('referral-created', 1, 'Referral invitation', 'Measure a consent-based referral creation.', 'referral.created', 30, 0, 5),
  ('referral-activated', 1, 'Referral activation', 'Measure a referred account activation.', 'referral.activated', 20, 0, 5),
  ('success-story-approved', 1, 'Approved success story', 'Publish metrics only after evidence review and explicit approval.', 'success_story.approved', 10, 0, 5)
ON CONFLICT (workflow_key, version) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  event_type = EXCLUDED.event_type, enabled = true, updated_at = now();

INSERT INTO public.workflow_actions (workflow_id, action_key, action_type, action_order, configuration, delay_seconds)
SELECT w.id, a.action_key, a.action_type, a.action_order, a.configuration, a.delay_seconds
FROM public.workflow_definitions w
JOIN (VALUES
  ('new-idea-discovery', 'metric', 'record_growth_event', 10, '{"event_name":"idea_submitted"}'::jsonb, 0),
  ('new-idea-discovery', 'activity', 'create_activity', 20, '{"type":"idea_submitted","message":"A new idea entered community discovery."}'::jsonb, 0),
  ('new-idea-discovery', 'next-action', 'set_next_best_action', 30, '{"action_key":"share_idea","title":"Invite relevant collaborators","reason":"Early discovery improves time to first meaningful interaction.","action_url":"/"}'::jsonb, 0),
  ('new-idea-discovery', 'engagement-check', 'schedule_event', 40, '{"event_type":"idea.engagement_check_due"}'::jsonb, 86400),
  ('zero-engagement-rescue', 'creator-guidance', 'set_entity_owner_next_action_if_zero_engagement', 10, '{"action_key":"improve_discovery","title":"Improve this idea’s discoverability","reason":"No meaningful interaction was recorded during the initial discovery window.","action_url":"/"}'::jsonb, 0),
  ('ordinary-upward-vote', 'metric', 'record_growth_event', 10, '{"event_name":"vote_cast","vote_type":"upward"}'::jsonb, 0),
  ('ordinary-upward-vote', 'activity', 'create_activity', 20, '{"type":"upward_vote","message":"The community cast an Upward Trigger."}'::jsonb, 0),
  ('try-again-refinement', 'metric', 'record_growth_event', 10, '{"event_name":"vote_cast","vote_type":"try_again"}'::jsonb, 0),
  ('try-again-refinement', 'creator-guidance', 'set_entity_owner_next_action', 20, '{"action_key":"consider_refinement","title":"Review Try Again feedback","reason":"Try Again is a product-improvement signal, not a rejection.","action_url":"/"}'::jsonb, 0),
  ('momentum-progression', 'metric', 'record_growth_event', 10, '{"event_name":"momentum_changed"}'::jsonb, 0),
  ('conviction-acceleration', 'metric', 'record_growth_event', 10, '{"event_name":"conviction_changed"}'::jsonb, 0),
  ('trigger-squad-readiness', 'metric', 'record_growth_event', 10, '{"event_name":"trigger_activated"}'::jsonb, 0),
  ('trigger-squad-readiness', 'next-action', 'set_entity_owner_next_action', 20, '{"action_key":"review_squad_candidates","title":"Review squad readiness","reason":"The Trigger is ready for authorized collaborator matching.","action_url":"/"}'::jsonb, 0),
  ('trigger-squad-readiness', 'candidate-matching-task', 'create_agent_task', 30, '{"agent_key":"squad-match-agent","task_type":"match_squad_candidates","priority":"high"}'::jsonb, 0),
  ('double-trigger-prime-time', 'metric', 'record_growth_event', 10, '{"event_name":"double_triggered"}'::jsonb, 0),
  ('double-trigger-prime-time', 'next-action', 'set_entity_owner_next_action', 20, '{"action_key":"prepare_prime_time","title":"Prepare for Prime Time","reason":"Double Trigger scheduled a Prime Time spotlight.","action_url":"/"}'::jsonb, 0),
  ('prime-time-scheduled', 'metric', 'record_growth_event', 10, '{"event_name":"prime_time_scheduled"}'::jsonb, 0),
  ('prime-time-scheduled', 'preparation', 'set_entity_owner_next_action', 20, '{"action_key":"prime_time_preparation","title":"Prepare your Prime Time spotlight","reason":"Prime Time is scheduled; review the idea, evidence, and desired next step.","action_url":"/"}'::jsonb, 0),
  ('prime-time-scheduled', 't-minus-60', 'create_reminder', 30, '{"reminder_type":"prime_time","title":"Prime Time starts in 60 minutes","priority":"high"}'::jsonb, 0),
  ('prime-time-scheduled', 't-minus-30', 'create_reminder', 40, '{"reminder_type":"prime_time","title":"Prime Time starts in 30 minutes","priority":"high"}'::jsonb, 1800),
  ('prime-time-scheduled', 't-minus-10', 'create_reminder', 50, '{"reminder_type":"prime_time","title":"Prime Time starts in 10 minutes","priority":"high"}'::jsonb, 3000),
  ('prime-time-completed', 'metric', 'record_growth_event', 10, '{"event_name":"prime_time_completed"}'::jsonb, 0),
  ('prime-time-completed', 'follow-through', 'set_entity_owner_next_action', 20, '{"action_key":"prime_time_follow_through","title":"Follow through on Prime Time interest","reason":"Convert live interest into one concrete accountable next step.","action_url":"/"}'::jsonb, 0),
  ('squad-member-onboarding', 'metric', 'record_growth_event', 10, '{"event_name":"squad_member_joined"}'::jsonb, 0),
  ('squad-member-onboarding', 'next-action', 'set_next_best_action', 20, '{"action_key":"complete_squad_onboarding","title":"Complete your squad onboarding","reason":"A clear role and first task reduce time to contribution.","action_url":"/"}'::jsonb, 0),
  ('squad-member-onboarding', 'notification', 'create_notification', 30, '{"message":"Welcome to the squad. Your next useful action is ready.","preference_key":"email_squad_invites","scope_key":"squad_onboarding","channel":"in_app","max_per_window":1,"window_seconds":86400}'::jsonb, 0),
  ('milestone-created', 'metric', 'record_growth_event', 10, '{"event_name":"milestone_created"}'::jsonb, 0),
  ('milestone-created', 'owner-guidance', 'set_entity_owner_next_action', 20, '{"action_key":"assign_milestone_owner","title":"Assign an owner and success measure","reason":"Milestones move faster when accountability and evidence are explicit.","action_url":"/"}'::jsonb, 0),
  ('milestone-completed', 'metric', 'record_growth_event', 10, '{"event_name":"milestone_completed"}'::jsonb, 0),
  ('milestone-completed', 'knowledge-prompt', 'set_entity_owner_next_action', 20, '{"action_key":"capture_milestone_learning","title":"Capture what this milestone taught","reason":"Reusable evidence turns execution into compounding platform knowledge.","action_url":"/knowledge"}'::jsonb, 0),
  ('knowledge-published', 'metric', 'record_growth_event', 10, '{"event_name":"knowledge_published"}'::jsonb, 0),
  ('responsible-share', 'metric', 'record_growth_event', 10, '{"event_name":"responsible_share"}'::jsonb, 0),
  ('referral-created', 'metric', 'record_growth_event', 10, '{"event_name":"referral_created"}'::jsonb, 0),
  ('referral-activated', 'metric', 'record_growth_event', 10, '{"event_name":"referral_activated"}'::jsonb, 0),
  ('success-story-approved', 'metric', 'record_growth_event', 10, '{"event_name":"success_story_approved","evidence_required":true,"approval_required":true}'::jsonb, 0)
) AS a(workflow_key, action_key, action_type, action_order, configuration, delay_seconds)
  ON a.workflow_key = w.workflow_key AND w.version = 1
ON CONFLICT (workflow_id, action_key) DO UPDATE SET
  action_type = EXCLUDED.action_type, action_order = EXCLUDED.action_order,
  configuration = EXCLUDED.configuration, delay_seconds = EXCLUDED.delay_seconds;

INSERT INTO public.scheduled_jobs
  (job_key, title, description, frequency, edge_function_name, status, config)
VALUES
  ('workflow-runtime', 'Workflow OS Runtime', 'Drain queued domain-event workflow executions with leases, retries, and dead-letter handling.', '* * * * *', 'workflow-runtime', 'active', '{"batch_size":20}'::jsonb)
ON CONFLICT (job_key) DO UPDATE SET
  title = EXCLUDED.title, description = EXCLUDED.description,
  frequency = EXCLUDED.frequency, edge_function_name = EXCLUDED.edge_function_name,
  config = EXCLUDED.config, updated_at = now();
