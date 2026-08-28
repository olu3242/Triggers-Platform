/*
  # Converge ordinary and conviction voting

  Keeps the two voting systems distinct:
  - trigger_votes drives Upward/Try Again counts and ordinary momentum.
  - idea_votes drives quadratic-credit conviction and Double Trigger state.

  All protected counters and lifecycle transitions are calculated in PostgreSQL.
*/

-- The later automation trigger referenced the removed workflow `triggers` table and
-- obsolete columns. It ran in addition to the original momentum trigger and could
-- abort otherwise valid votes.
DROP TRIGGER IF EXISTS on_vote_inserted ON public.trigger_votes;
DROP FUNCTION IF EXISTS public.handle_vote_automation();
DROP FUNCTION IF EXISTS public.auto_create_trigger_from_momentum(uuid);
DROP FUNCTION IF EXISTS public.calculate_trigger_momentum(uuid);

-- The original `votes` + `ideas.votes` toggle is retained as historical data only.
-- It is no longer an automation source; trigger_votes is the one ordinary vote path.
DROP TRIGGER IF EXISTS vote_count_update ON public.votes;
DROP TRIGGER IF EXISTS idea_trigger_activation ON public.ideas;

CREATE OR REPLACE FUNCTION public.update_idea_momentum()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_idea_id uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.idea_id ELSE NEW.idea_id END;
  v_upward integer;
  v_try_again integer;
  v_idea public.ideas%ROWTYPE;
  v_activated boolean := false;
BEGIN
  IF v_idea_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT
    count(*) FILTER (WHERE vote_type = 'upward')::integer,
    count(*) FILTER (WHERE vote_type = 'try_again')::integer
  INTO v_upward, v_try_again
  FROM public.trigger_votes
  WHERE idea_id = v_idea_id;

  PERFORM set_config('triggers.lifecycle_write', 'on', true);
  UPDATE public.ideas
  SET upward_triggers = COALESCE(v_upward, 0),
      try_again_triggers = COALESCE(v_try_again, 0),
      momentum_score = COALESCE(v_upward, 0) - COALESCE(v_try_again, 0),
      status = CASE
        WHEN COALESCE(v_upward, 0) - COALESCE(v_try_again, 0) >= 50
          AND COALESCE(impact_score, 0) >= 70
          AND status = 'submitted'
        THEN 'triggered'
        ELSE status
      END
  WHERE id = v_idea_id
  RETURNING * INTO v_idea;

  v_activated := v_idea.status = 'triggered'
    AND NOT EXISTS (
      SELECT 1 FROM public.innovation_triggers WHERE idea_id = v_idea_id
    );

  IF v_activated THEN
    INSERT INTO public.innovation_triggers (idea_id, title, description, stage)
    SELECT v_idea.id, v_idea.title, v_idea.description, 'validation'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.innovation_triggers WHERE idea_id = v_idea.id
    );

    INSERT INTO public.activity_feed (type, entity_id, user_id, message, metadata)
    VALUES (
      'trigger_activated',
      v_idea.id,
      v_idea.submitted_by,
      'Community momentum activated: ' || v_idea.title,
      jsonb_build_object(
        'source', 'ordinary_voting',
        'upward_triggers', v_upward,
        'try_again_triggers', v_try_again,
        'momentum_score', v_upward - v_try_again
      )
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_votes_momentum_trigger ON public.trigger_votes;
CREATE TRIGGER trigger_votes_momentum_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.trigger_votes
  FOR EACH ROW EXECUTE FUNCTION public.update_idea_momentum();

-- Browser sessions may read their wallet and public voting state, but cannot mint,
-- spend, or directly author aggregate/lifecycle rows.
DROP POLICY IF EXISTS "Users can update own credits" ON public.vote_credits;
DROP POLICY IF EXISTS "System can insert credits" ON public.vote_credits;
DROP POLICY IF EXISTS "System can insert transactions" ON public.credit_transactions;
DROP POLICY IF EXISTS "Users can insert own votes" ON public.idea_votes;
DROP POLICY IF EXISTS "Users can update own votes" ON public.idea_votes;
DROP POLICY IF EXISTS "System can manage conviction votes" ON public.conviction_votes;
DROP POLICY IF EXISTS "System can manage idea conviction" ON public.idea_conviction;
DROP POLICY IF EXISTS "System can manage prime time events" ON public.prime_time_events;
DROP POLICY IF EXISTS "System can insert reputation events" ON public.reputation_events;
DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "System can create triggers" ON public.innovation_triggers;
DROP POLICY IF EXISTS "System can update triggers" ON public.innovation_triggers;

-- Existing users from before the credit initializer are made usable without
-- allowing clients to create their own wallets.
INSERT INTO public.vote_credits (user_id, balance, total_earned, total_spent)
SELECT u.id, 100, 100, 0
FROM public.users u
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.guard_idea_lifecycle_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
    AND COALESCE(current_setting('triggers.lifecycle_write', true), '') <> 'on'
    AND (
      NEW.upward_triggers IS DISTINCT FROM OLD.upward_triggers OR
      NEW.try_again_triggers IS DISTINCT FROM OLD.try_again_triggers OR
      NEW.momentum_score IS DISTINCT FROM OLD.momentum_score OR
      NEW.conviction_score IS DISTINCT FROM OLD.conviction_score OR
      NEW.is_double_triggered IS DISTINCT FROM OLD.is_double_triggered OR
      NEW.double_trigger_at IS DISTINCT FROM OLD.double_trigger_at OR
      NEW.prime_time_status IS DISTINCT FROM OLD.prime_time_status OR
      NEW.status IS DISTINCT FROM OLD.status
    )
  THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Voting counters and lifecycle fields are managed by trusted database functions';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_idea_lifecycle_fields ON public.ideas;
CREATE TRIGGER guard_idea_lifecycle_fields
  BEFORE UPDATE ON public.ideas
  FOR EACH ROW EXECUTE FUNCTION public.guard_idea_lifecycle_fields();

CREATE OR REPLACE FUNCTION public.activate_double_trigger(p_idea_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_idea public.ideas%ROWTYPE;
  v_threshold numeric;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_idea
  FROM public.ideas
  WHERE id = p_idea_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  SELECT double_trigger_threshold INTO v_threshold
  FROM public.idea_conviction
  WHERE idea_id = p_idea_id;

  IF v_idea.is_double_triggered
    OR COALESCE(v_idea.conviction_score, 0) < COALESCE(v_threshold, 2000)
  THEN
    RETURN false;
  END IF;

  PERFORM set_config('triggers.lifecycle_write', 'on', true);
  UPDATE public.ideas
  SET is_double_triggered = true,
      double_trigger_at = v_now,
      prime_time_status = 'scheduled'
  WHERE id = p_idea_id;

  UPDATE public.idea_conviction
  SET is_double_triggered = true,
      double_trigger_at = v_now,
      updated_at = v_now
  WHERE idea_id = p_idea_id;

  INSERT INTO public.prime_time_events (idea_id, scheduled_at, status)
  SELECT p_idea_id, v_now + interval '1 hour', 'scheduled'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.prime_time_events WHERE idea_id = p_idea_id
  );

  INSERT INTO public.notifications (user_id, message)
  SELECT recipient.user_id,
    CASE WHEN recipient.user_id = v_idea.submitted_by
      THEN 'Double Trigger activated for "' || v_idea.title || '". Prime Time is scheduled.'
      ELSE 'An idea you supported reached Double Trigger: "' || v_idea.title || '".'
    END
  FROM (
    SELECT v_idea.submitted_by AS user_id
    UNION
    SELECT user_id FROM public.idea_votes WHERE idea_id = p_idea_id
  ) recipient
  WHERE recipient.user_id IS NOT NULL;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.activate_double_trigger(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cast_conviction_vote(p_idea_id uuid, p_vote_count integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_wallet public.vote_credits%ROWTYPE;
  v_reputation integer := 0;
  v_multiplier numeric(3,2) := 1.0;
  v_delegated integer := 0;
  v_cost integer;
  v_influence numeric(10,2);
  v_score numeric(10,2);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Authentication required';
  END IF;
  IF p_vote_count IS NULL OR p_vote_count < 1 OR p_vote_count > 10 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Vote count must be between 1 and 10';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ideas WHERE id = p_idea_id) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Idea not found';
  END IF;

  INSERT INTO public.vote_credits (user_id, balance, total_earned, total_spent)
  VALUES (v_user_id, 100, 100, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.vote_credits
  WHERE user_id = v_user_id
  FOR UPDATE;

  v_cost := p_vote_count * p_vote_count;
  IF v_wallet.balance < v_cost THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'Insufficient vote credits';
  END IF;

  SELECT COALESCE(reputation, 0) INTO v_reputation
  FROM public.users WHERE id = v_user_id;
  v_multiplier := CASE
    WHEN v_reputation >= 1000 THEN 2.0
    WHEN v_reputation >= 500 THEN 1.5
    WHEN v_reputation >= 100 THEN 1.2
    ELSE 1.0
  END;

  SELECT count(DISTINCT d.delegator_id)::integer INTO v_delegated
  FROM public.vote_delegations d
  JOIN public.ideas i ON i.id = p_idea_id
  WHERE d.delegate_id = v_user_id
    AND d.is_active = true
    AND (d.category IS NULL OR d.category = i.category);

  v_influence := (p_vote_count * v_multiplier) + COALESCE(v_delegated, 0);

  UPDATE public.vote_credits
  SET balance = balance - v_cost,
      total_spent = total_spent + v_cost,
      updated_at = now()
  WHERE user_id = v_user_id;

  INSERT INTO public.credit_transactions (
    user_id, amount, transaction_type, description, idea_id
  ) VALUES (
    v_user_id, -v_cost, 'vote',
    format('Cast %s conviction vote(s) (%s influence)', p_vote_count, v_influence),
    p_idea_id
  );

  INSERT INTO public.idea_votes (
    idea_id, user_id, vote_count, quadratic_cost,
    reputation_multiplier, delegated_power, final_influence
  ) VALUES (
    p_idea_id, v_user_id, p_vote_count, v_cost,
    v_multiplier, v_delegated, v_influence
  )
  ON CONFLICT (idea_id, user_id) DO UPDATE SET
    vote_count = idea_votes.vote_count + EXCLUDED.vote_count,
    quadratic_cost = idea_votes.quadratic_cost + EXCLUDED.quadratic_cost,
    reputation_multiplier = EXCLUDED.reputation_multiplier,
    delegated_power = EXCLUDED.delegated_power,
    final_influence = idea_votes.final_influence + EXCLUDED.final_influence;

  SELECT COALESCE(sum(final_influence), 0) INTO v_score
  FROM public.idea_votes WHERE idea_id = p_idea_id;

  INSERT INTO public.idea_conviction (idea_id, conviction_score, trend)
  VALUES (p_idea_id, v_score, 'rising')
  ON CONFLICT (idea_id) DO UPDATE SET
    conviction_score = EXCLUDED.conviction_score,
    trend = CASE
      WHEN EXCLUDED.conviction_score > idea_conviction.conviction_score THEN 'rising'
      WHEN EXCLUDED.conviction_score < idea_conviction.conviction_score THEN 'falling'
      ELSE 'stable'
    END,
    updated_at = now();

  PERFORM set_config('triggers.lifecycle_write', 'on', true);
  UPDATE public.ideas SET conviction_score = v_score WHERE id = p_idea_id;
  PERFORM public.activate_double_trigger(p_idea_id);

  RETURN jsonb_build_object(
    'quadraticCost', v_cost,
    'reputationMultiplier', v_multiplier,
    'delegatedPower', v_delegated,
    'finalInfluence', v_influence,
    'convictionScore', v_score
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cast_conviction_vote(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cast_conviction_vote(uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.process_double_triggers()
RETURNS TABLE (idea_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Service-role access required';
  END IF;

  FOR v_id IN
    SELECT i.id
    FROM public.ideas i
    JOIN public.idea_conviction c ON c.idea_id = i.id
    WHERE i.is_double_triggered = false
      AND i.conviction_score >= c.double_trigger_threshold
  LOOP
    IF public.activate_double_trigger(v_id) THEN
      idea_id := v_id;
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.process_double_triggers() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_double_triggers() TO service_role;
