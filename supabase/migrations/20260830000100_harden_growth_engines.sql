/*
  # Harden deterministic growth engines

  Converges community signals, referrals, invitations, and abuse decisions on
  authenticated database commands. Workflow OS remains the only orchestrator.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Command receipts make retries deterministic without overloading domain rows.
CREATE TABLE IF NOT EXISTS public.growth_command_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  command_type text NOT NULL,
  idempotency_key text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (actor_id, command_type, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.growth_integrity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  entity_type text,
  entity_id uuid,
  decision text NOT NULL CHECK (decision IN ('allow', 'rate_limit', 'review', 'block')),
  rule_id text NOT NULL,
  reason_code text NOT NULL,
  correlation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS growth_receipts_actor_created_idx
  ON public.growth_command_receipts (actor_id, command_type, created_at DESC);
CREATE INDEX IF NOT EXISTS growth_integrity_actor_created_idx
  ON public.growth_integrity_events (actor_id, action_type, created_at DESC);
CREATE INDEX IF NOT EXISTS growth_integrity_decision_created_idx
  ON public.growth_integrity_events (decision, created_at DESC);

ALTER TABLE public.growth_command_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_integrity_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users inspect own growth command receipts" ON public.growth_command_receipts;
CREATE POLICY "Users inspect own growth command receipts"
  ON public.growth_command_receipts FOR SELECT TO authenticated
  USING (actor_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Admins inspect growth integrity events" ON public.growth_integrity_events;
CREATE POLICY "Admins inspect growth integrity events"
  ON public.growth_integrity_events FOR SELECT TO authenticated
  USING ((SELECT public.is_admin(auth.uid())));

REVOKE ALL ON public.growth_command_receipts, public.growth_integrity_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.growth_command_receipts TO authenticated;
GRANT SELECT ON public.growth_integrity_events TO authenticated;
GRANT ALL ON public.growth_command_receipts, public.growth_integrity_events TO service_role;

-- Ordinary signal rows are only mutated through the authenticated commands below.
ALTER TABLE public.trigger_votes ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
DROP POLICY IF EXISTS "Authenticated users can vote" ON public.trigger_votes;
DROP POLICY IF EXISTS "Users can update own votes" ON public.trigger_votes;
DROP POLICY IF EXISTS "Users can delete own votes" ON public.trigger_votes;
REVOKE INSERT, UPDATE, DELETE ON public.trigger_votes FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_growth_integrity(
  p_actor_id uuid, p_action_type text, p_entity_type text, p_entity_id uuid,
  p_decision text, p_rule_id text, p_reason_code text, p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, pg_temp
AS $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.growth_integrity_events (
    actor_id, action_type, entity_type, entity_id, decision, rule_id, reason_code, metadata
  ) VALUES (
    p_actor_id, p_action_type, p_entity_type, p_entity_id, p_decision, p_rule_id,
    p_reason_code, COALESCE(p_metadata, '{}'::jsonb)
  ) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.record_growth_integrity(uuid,text,text,uuid,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cast_community_signal(
  p_idea_id uuid, p_signal text, p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid(); v_existing public.trigger_votes%ROWTYPE;
  v_receipt jsonb; v_result jsonb; v_action text; v_count integer;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='Authentication required'; END IF;
  IF p_signal NOT IN ('upward', 'try_again') THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Invalid community signal'; END IF;
  IF length(trim(COALESCE(p_idempotency_key,''))) < 8 THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Idempotency key is required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ideas WHERE id=p_idea_id) THEN RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='Idea not found'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_idea_id::text, 0));
  SELECT result INTO v_receipt FROM public.growth_command_receipts
    WHERE actor_id=v_actor AND command_type='community_signal' AND idempotency_key=p_idempotency_key;
  IF FOUND THEN RETURN v_receipt || jsonb_build_object('duplicate', true); END IF;

  SELECT count(*)::integer INTO v_count FROM public.growth_command_receipts
    WHERE actor_id=v_actor AND command_type='community_signal' AND created_at > now()-interval '1 hour';
  IF v_count >= 30 THEN
    PERFORM public.record_growth_integrity(v_actor,'community_signal','idea',p_idea_id,'rate_limit','GE-VOTE-001','hourly_signal_limit');
    v_result:=jsonb_build_object('ideaId',p_idea_id,'action','blocked','reason','rate_limited','duplicate',false);
    INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
      VALUES(v_actor,'community_signal',p_idempotency_key,'idea',p_idea_id,v_result);
    RETURN v_result;
  END IF;

  SELECT * INTO v_existing FROM public.trigger_votes WHERE user_id=v_actor AND idea_id=p_idea_id FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.trigger_votes(user_id,idea_id,vote_type) VALUES(v_actor,p_idea_id,p_signal) RETURNING * INTO v_existing;
    v_action := 'cast';
  ELSIF v_existing.vote_type = p_signal THEN
    v_action := 'unchanged';
  ELSE
    UPDATE public.trigger_votes SET vote_type=p_signal, updated_at=now() WHERE id=v_existing.id RETURNING * INTO v_existing;
    v_action := 'changed';
  END IF;

  v_result := jsonb_build_object('voteId',v_existing.id,'ideaId',p_idea_id,'signal',p_signal,'action',v_action,'duplicate',false);
  INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
    VALUES(v_actor,'community_signal',p_idempotency_key,'idea',p_idea_id,v_result);
  PERFORM public.record_growth_integrity(v_actor,'community_signal','idea',p_idea_id,'allow','GE-VOTE-000','policy_passed');
  IF v_action <> 'unchanged' THEN
    PERFORM public.enqueue_domain_event(
      CASE WHEN v_action='changed' THEN 'vote.changed' WHEN p_signal='upward' THEN 'vote.upward_cast' ELSE 'vote.try_again_cast' END,
      v_actor,'idea',p_idea_id,jsonb_build_object('vote_id',v_existing.id,'signal',p_signal,'action',v_action),
      '{}'::jsonb,'growth_engine','growth:'||v_actor||':'||p_idempotency_key
    );
  END IF;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.retract_community_signal(p_idea_id uuid, p_idempotency_key text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, pg_temp
AS $$
DECLARE v_actor uuid:=auth.uid(); v_vote public.trigger_votes%ROWTYPE; v_result jsonb; v_receipt jsonb;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='Authentication required'; END IF;
  IF length(trim(COALESCE(p_idempotency_key,''))) < 8 THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Idempotency key is required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_idea_id::text, 0));
  SELECT result INTO v_receipt FROM public.growth_command_receipts
    WHERE actor_id=v_actor AND command_type='community_signal_retract' AND idempotency_key=p_idempotency_key;
  IF FOUND THEN RETURN v_receipt || jsonb_build_object('duplicate',true); END IF;
  SELECT * INTO v_vote FROM public.trigger_votes WHERE user_id=v_actor AND idea_id=p_idea_id FOR UPDATE;
  IF FOUND THEN DELETE FROM public.trigger_votes WHERE id=v_vote.id; END IF;
  v_result:=jsonb_build_object('ideaId',p_idea_id,'action',CASE WHEN FOUND THEN 'retracted' ELSE 'unchanged' END,'duplicate',false);
  INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
    VALUES(v_actor,'community_signal_retract',p_idempotency_key,'idea',p_idea_id,v_result);
  IF v_vote.id IS NOT NULL THEN
    PERFORM public.enqueue_domain_event('vote.retracted',v_actor,'idea',p_idea_id,
      jsonb_build_object('vote_id',v_vote.id,'previous_signal',v_vote.vote_type),'{}'::jsonb,
      'growth_engine','growth:'||v_actor||':'||p_idempotency_key);
  END IF;
  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.cast_community_signal(uuid,text,text), public.retract_community_signal(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cast_community_signal(uuid,text,text), public.retract_community_signal(uuid,text) TO authenticated;

-- The earlier insert-only event trigger would duplicate events produced by the command.
DROP TRIGGER IF EXISTS workflow_event_ordinary_vote ON public.trigger_votes;

-- Durable, opaque referral codes and single-attribution state.
CREATE TABLE IF NOT EXISTS public.referral_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^TRG-[A-F0-9]{16}$'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.referral_codes
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;
WITH ranked AS (
  SELECT id,row_number() OVER(PARTITION BY user_id ORDER BY created_at,id) AS position FROM public.referral_codes WHERE status='active'
)
UPDATE public.referral_codes c SET status='revoked' FROM ranked r WHERE c.id=r.id AND r.position>1;
UPDATE public.referral_codes SET code='TRG-'||upper(encode(extensions.gen_random_bytes(8),'hex'))
  WHERE status='active' AND code !~ '^TRG-[A-F0-9]{16}$';
ALTER TABLE public.referral_codes DROP CONSTRAINT IF EXISTS referral_codes_status_check;
ALTER TABLE public.referral_codes ADD CONSTRAINT referral_codes_status_check CHECK(status IN('active','revoked'));
ALTER TABLE public.referrals
  ADD COLUMN IF NOT EXISTS referral_code_id uuid REFERENCES public.referral_codes(id),
  ADD COLUMN IF NOT EXISTS attributed_at timestamptz,
  ADD COLUMN IF NOT EXISTS qualified_at timestamptz,
  ADD COLUMN IF NOT EXISTS qualification_reason text,
  ADD COLUMN IF NOT EXISTS integrity_status text NOT NULL DEFAULT 'allow';
WITH ranked AS (
  SELECT id,row_number() OVER(PARTITION BY referred_user ORDER BY created_at,id) AS position
  FROM public.referrals WHERE referred_user IS NOT NULL
)
UPDATE public.referrals r SET referred_user=NULL,integrity_status='review'
FROM ranked d WHERE r.id=d.id AND d.position>1;
CREATE UNIQUE INDEX IF NOT EXISTS referrals_referred_user_once_idx ON public.referrals(referred_user) WHERE referred_user IS NOT NULL;
CREATE INDEX IF NOT EXISTS referral_codes_code_idx ON public.referral_codes(code);
CREATE UNIQUE INDEX IF NOT EXISTS referral_codes_active_user_once_idx ON public.referral_codes(user_id) WHERE status='active';
CREATE INDEX IF NOT EXISTS referrals_qualified_idx ON public.referrals(qualified_at) WHERE qualified_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.referral_reward_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id uuid NOT NULL UNIQUE REFERENCES public.referrals(id) ON DELETE CASCADE,
  beneficiary_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_type text NOT NULL DEFAULT 'referral_qualification',
  amount integer NOT NULL DEFAULT 50 CHECK(amount>0),
  status text NOT NULL DEFAULT 'granted' CHECK(status IN ('granted','withheld','revoked')),
  idempotency_key text NOT NULL UNIQUE,
  granted_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS referral_reward_trigger ON public.referrals;
DROP FUNCTION IF EXISTS public.reward_referral();
DROP POLICY IF EXISTS "Users can create referrals" ON public.referrals;
REVOKE INSERT, UPDATE, DELETE ON public.referrals FROM anon, authenticated;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_reward_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.referral_codes, public.referral_reward_entitlements FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.referral_codes, public.referral_reward_entitlements TO service_role;

CREATE OR REPLACE FUNCTION public.get_or_create_referral_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid(); v_code text;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Authentication required'; END IF;
  SELECT code INTO v_code FROM public.referral_codes WHERE user_id=v_actor AND status='active';
  IF FOUND THEN RETURN v_code; END IF;
  LOOP
    v_code:='TRG-'||upper(encode(extensions.gen_random_bytes(8),'hex'));
    BEGIN
      INSERT INTO public.referral_codes(user_id,code) VALUES(v_actor,v_code);
      RETURN v_code;
    EXCEPTION WHEN unique_violation THEN
      SELECT code INTO v_code FROM public.referral_codes WHERE user_id=v_actor AND status='active';
      IF FOUND THEN RETURN v_code; END IF;
    END;
  END LOOP;
  RETURN v_code;
END; $$;

CREATE OR REPLACE FUNCTION public.attribute_referral(p_code text, p_idempotency_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid(); v_code public.referral_codes%ROWTYPE; v_ref public.referrals%ROWTYPE; v_result jsonb; v_recent integer; v_integrity text:='allow';
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Authentication required'; END IF;
  SELECT * INTO v_code FROM public.referral_codes WHERE code=upper(trim(p_code)) AND status='active'
    AND (expires_at IS NULL OR expires_at>now());
  IF NOT FOUND THEN RETURN jsonb_build_object('attributed',false,'reason','invalid_or_expired'); END IF;
  IF v_code.user_id=v_actor THEN
    PERFORM public.record_growth_integrity(v_actor,'referral_attribution','referral_code',v_code.id,'block','GE-REF-001','self_referral');
    RETURN jsonb_build_object('attributed',false,'reason','self_referral');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('referral:'||v_actor::text,0));
  SELECT * INTO v_ref FROM public.referrals WHERE referred_user=v_actor;
  IF FOUND THEN RETURN jsonb_build_object('attributed',true,'referralId',v_ref.id,'duplicate',true); END IF;
  SELECT count(*)::integer INTO v_recent FROM public.referrals WHERE referrer_id=v_code.user_id AND attributed_at>now()-interval '1 day';
  IF v_recent>=20 THEN v_integrity:='review'; END IF;
  INSERT INTO public.referrals(referrer_id,referred_user,referral_code_id,attributed_at,integrity_status)
    VALUES(v_code.user_id,v_actor,v_code.id,now(),v_integrity) RETURNING * INTO v_ref;
  v_result:=jsonb_build_object('attributed',true,'referralId',v_ref.id,'duplicate',false);
  INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
    VALUES(v_actor,'referral_attribution',p_idempotency_key,'referral',v_ref.id,v_result)
    ON CONFLICT(actor_id,command_type,idempotency_key) DO NOTHING;
  PERFORM public.enqueue_domain_event('referral.attributed',v_actor,'referral',v_ref.id,
    jsonb_build_object('referrer_id',v_code.user_id),'{}'::jsonb,'growth_engine','referral:'||v_ref.id||':attributed');
  PERFORM public.record_growth_integrity(v_actor,'referral_attribution','referral',v_ref.id,v_integrity,
    CASE WHEN v_integrity='review' THEN 'GE-REF-002' ELSE 'GE-REF-000' END,
    CASE WHEN v_integrity='review' THEN 'rapid_referral_review' ELSE 'policy_passed' END);
  RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION public.qualify_referral_for_first_idea()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions,pg_temp AS $$
DECLARE v_ref public.referrals%ROWTYPE;
BEGIN
  IF NEW.submitted_by IS NULL OR NEW.status NOT IN ('submitted','triggered') THEN RETURN NEW; END IF;
  SELECT * INTO v_ref FROM public.referrals WHERE referred_user=NEW.submitted_by AND qualified_at IS NULL FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=NEW.submitted_by AND email_confirmed_at IS NOT NULL) THEN RETURN NEW; END IF;
  UPDATE public.referrals SET qualified_at=now(),qualification_reason='verified_first_valid_idea',rewarded=(v_ref.integrity_status='allow') WHERE id=v_ref.id;
  INSERT INTO public.referral_reward_entitlements(referral_id,beneficiary_id,status,idempotency_key)
    VALUES(v_ref.id,v_ref.referrer_id,CASE WHEN v_ref.integrity_status='allow' THEN 'granted' ELSE 'withheld' END,'referral:'||v_ref.id||':qualified') ON CONFLICT(referral_id) DO NOTHING;
  INSERT INTO public.tokens(user_id,amount,reason)
    SELECT v_ref.referrer_id,50,'Qualified referral bonus:'||v_ref.id
    WHERE v_ref.integrity_status='allow' AND NOT EXISTS(SELECT 1 FROM public.tokens WHERE user_id=v_ref.referrer_id AND reason='Qualified referral bonus:'||v_ref.id);
  PERFORM public.enqueue_domain_event('referral.qualified',v_ref.referrer_id,'referral',v_ref.id,
    jsonb_build_object('referred_user',NEW.submitted_by,'idea_id',NEW.id),'{}'::jsonb,'growth_engine','referral:'||v_ref.id||':qualified');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS growth_referral_qualification ON public.ideas;
CREATE TRIGGER growth_referral_qualification AFTER INSERT ON public.ideas FOR EACH ROW EXECUTE FUNCTION public.qualify_referral_for_first_idea();

REVOKE ALL ON FUNCTION public.get_or_create_referral_code(), public.attribute_referral(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_referral_code(), public.attribute_referral(text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.qualify_referral_for_first_idea() FROM PUBLIC, anon, authenticated;

-- Purpose-bound, hashed invitation tokens. Plain tokens are returned once.
ALTER TABLE public.invites
  ADD COLUMN IF NOT EXISTS token_hash text,
  ADD COLUMN IF NOT EXISTS purpose text NOT NULL DEFAULT 'squad_membership',
  ADD COLUMN IF NOT EXISTS recipient_user_id uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS role_name text NOT NULL DEFAULT 'member',
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now()+interval '7 days'),
  ADD COLUMN IF NOT EXISTS max_uses integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS use_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revoked_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_by uuid REFERENCES auth.users(id);
ALTER TABLE public.invites DROP CONSTRAINT IF EXISTS invites_status_check;
ALTER TABLE public.invites ADD CONSTRAINT invites_status_check CHECK(status IN ('pending','accepted','declined','expired','revoked'));
ALTER TABLE public.invites DROP CONSTRAINT IF EXISTS invites_role_policy_check;
ALTER TABLE public.invites ADD CONSTRAINT invites_role_policy_check CHECK(role_name IN ('member','contributor'));
ALTER TABLE public.invites DROP CONSTRAINT IF EXISTS invites_use_limits_check;
ALTER TABLE public.invites ADD CONSTRAINT invites_use_limits_check CHECK(max_uses BETWEEN 1 AND 20 AND use_count BETWEEN 0 AND max_uses);
CREATE UNIQUE INDEX IF NOT EXISTS invites_token_hash_idx ON public.invites(token_hash) WHERE token_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS invites_recipient_status_idx ON public.invites(recipient_user_id,status);
CREATE INDEX IF NOT EXISTS invites_expiry_idx ON public.invites(expires_at) WHERE status='pending';
CREATE UNIQUE INDEX IF NOT EXISTS squads_trigger_user_once_idx ON public.squads(trigger_id,user_id);

DROP POLICY IF EXISTS "Users can create invites" ON public.invites;
DROP POLICY IF EXISTS "Users can update own invites" ON public.invites;
REVOKE INSERT,UPDATE,DELETE ON public.invites FROM anon,authenticated;
DROP TRIGGER IF EXISTS workflow_event_invite ON public.invites;

CREATE OR REPLACE FUNCTION public.create_growth_invitation(
  p_trigger_id uuid,p_recipient_email text,p_role_name text,p_expires_in_hours integer,p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid(); v_token text; v_inv public.invites%ROWTYPE; v_existing jsonb;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Authentication required'; END IF;
  IF p_role_name NOT IN ('member','contributor') THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Requested invitation role is not permitted'; END IF;
  IF p_expires_in_hours NOT BETWEEN 1 AND 720 THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='Invitation expiry is invalid'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.innovation_triggers t JOIN public.ideas i ON i.id=t.idea_id
    WHERE t.id=p_trigger_id AND i.submitted_by=v_actor) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Only the Trigger owner can invite members'; END IF;
  SELECT result INTO v_existing FROM public.growth_command_receipts
    WHERE actor_id=v_actor AND command_type='invitation_create' AND idempotency_key=p_idempotency_key;
  IF FOUND THEN RETURN v_existing || jsonb_build_object('duplicate',true); END IF;
  v_token:=encode(extensions.gen_random_bytes(32),'hex');
  INSERT INTO public.invites(trigger_id,sender_id,recipient_email,recipient_user_id,role_name,token_hash,expires_at)
    SELECT p_trigger_id,v_actor,lower(trim(p_recipient_email)),u.id,p_role_name,
      encode(extensions.digest(v_token,'sha256'),'hex'),now()+make_interval(hours=>p_expires_in_hours)
    FROM (SELECT 1) x LEFT JOIN public.users u ON lower(u.email)=lower(trim(p_recipient_email)) LIMIT 1
    RETURNING * INTO v_inv;
  v_existing:=jsonb_build_object('invitationId',v_inv.id,'token',v_token,'expiresAt',v_inv.expires_at,'duplicate',false);
  INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
    VALUES(v_actor,'invitation_create',p_idempotency_key,'invite',v_inv.id,v_existing-'token');
  PERFORM public.enqueue_domain_event('invitation.created',v_actor,'invite',v_inv.id,
    jsonb_build_object('trigger_id',p_trigger_id,'purpose','squad_membership','role',p_role_name),'{}'::jsonb,
    'growth_engine','invitation:'||v_inv.id||':created');
  RETURN v_existing;
END; $$;

CREATE OR REPLACE FUNCTION public.redeem_growth_invitation(p_token text,p_purpose text,p_idempotency_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid(); v_inv public.invites%ROWTYPE; v_email text; v_result jsonb; v_receipt jsonb; v_failures integer;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Authentication required'; END IF;
  SELECT result INTO v_receipt FROM public.growth_command_receipts
    WHERE actor_id=v_actor AND command_type='invitation_redeem' AND idempotency_key=p_idempotency_key;
  IF FOUND THEN RETURN v_receipt || jsonb_build_object('duplicate',true); END IF;
  SELECT count(*)::integer INTO v_failures FROM public.growth_integrity_events
    WHERE actor_id=v_actor AND action_type='invitation_redeem' AND decision IN('block','rate_limit') AND created_at>now()-interval '1 hour';
  IF v_failures>=10 THEN
    PERFORM public.record_growth_integrity(v_actor,'invitation_redeem','invite',NULL,'rate_limit','GE-INV-002','hourly_redemption_limit');
    RETURN jsonb_build_object('accepted',false,'reason','invalid_or_unavailable');
  END IF;
  SELECT * INTO v_inv FROM public.invites WHERE token_hash=encode(extensions.digest(p_token,'sha256'),'hex') FOR UPDATE;
  IF NOT FOUND THEN
    PERFORM public.record_growth_integrity(v_actor,'invitation_redeem','invite',NULL,'block','GE-INV-003','invalid_token');
    RETURN jsonb_build_object('accepted',false,'reason','invalid_or_unavailable');
  END IF;
  IF v_inv.status<>'pending' OR v_inv.revoked_at IS NOT NULL OR v_inv.expires_at<=now() OR v_inv.use_count>=v_inv.max_uses OR v_inv.purpose<>p_purpose THEN
    PERFORM public.record_growth_integrity(v_actor,'invitation_redeem','invite',v_inv.id,'block','GE-INV-004','state_or_purpose_invalid');
    RETURN jsonb_build_object('accepted',false,'reason','invalid_or_unavailable');
  END IF;
  SELECT lower(email) INTO v_email FROM auth.users WHERE id=v_actor;
  IF (v_inv.recipient_user_id IS NOT NULL AND v_inv.recipient_user_id<>v_actor)
     OR lower(v_inv.recipient_email)<>v_email THEN
    PERFORM public.record_growth_integrity(v_actor,'invitation_redeem','invite',v_inv.id,'block','GE-INV-001','recipient_mismatch');
    RETURN jsonb_build_object('accepted',false,'reason','invalid_or_unavailable');
  END IF;
  INSERT INTO public.squads(trigger_id,user_id,role) VALUES(v_inv.trigger_id,v_actor,v_inv.role_name)
    ON CONFLICT(trigger_id,user_id) DO NOTHING;
  UPDATE public.invites SET use_count=use_count+1,status='accepted',accepted_at=now(),accepted_by=v_actor WHERE id=v_inv.id;
  v_result:=jsonb_build_object('accepted',true,'invitationId',v_inv.id,'triggerId',v_inv.trigger_id,'role',v_inv.role_name,'duplicate',false);
  INSERT INTO public.growth_command_receipts(actor_id,command_type,idempotency_key,entity_type,entity_id,result)
    VALUES(v_actor,'invitation_redeem',p_idempotency_key,'invite',v_inv.id,v_result);
  PERFORM public.enqueue_domain_event('invitation.accepted',v_actor,'invite',v_inv.id,
    jsonb_build_object('trigger_id',v_inv.trigger_id,'role',v_inv.role_name),'{}'::jsonb,'growth_engine','invitation:'||v_inv.id||':accepted');
  RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION public.revoke_growth_invitation(p_invitation_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Authentication required'; END IF;
  UPDATE public.invites SET status='revoked',revoked_at=now()
    WHERE id=p_invitation_id AND sender_id=v_actor AND status='pending';
  RETURN FOUND;
END; $$;

REVOKE ALL ON FUNCTION public.create_growth_invitation(uuid,text,text,integer,text), public.redeem_growth_invitation(text,text,text), public.revoke_growth_invitation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_growth_invitation(uuid,text,text,integer,text), public.redeem_growth_invitation(text,text,text), public.revoke_growth_invitation(uuid) TO authenticated;

-- Service-only reconciliation repairs cached counts from authoritative vote rows.
CREATE OR REPLACE FUNCTION public.reconcile_community_signal_counts()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_count integer;
BEGIN
  IF COALESCE(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Service-role access required'; END IF;
  WITH expected AS (
    SELECT i.id,count(v.id) FILTER(WHERE v.vote_type='upward')::integer upward,
      count(v.id) FILTER(WHERE v.vote_type='try_again')::integer retry
    FROM public.ideas i LEFT JOIN public.trigger_votes v ON v.idea_id=i.id GROUP BY i.id
  ), repaired AS (
    UPDATE public.ideas i SET upward_triggers=e.upward,try_again_triggers=e.retry,momentum_score=e.upward-e.retry
    FROM expected e WHERE i.id=e.id AND (i.upward_triggers,i.try_again_triggers,i.momentum_score) IS DISTINCT FROM (e.upward,e.retry,e.upward-e.retry)
    RETURNING i.id
  ) SELECT count(*) INTO v_count FROM repaired;
  RETURN v_count;
END; $$;
REVOKE ALL ON FUNCTION public.reconcile_community_signal_counts() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_community_signal_counts() TO service_role;

-- Growth events are routed into existing durable Workflow OS definitions.
INSERT INTO public.workflow_definitions(workflow_key,version,name,description,event_type,priority,cooldown_seconds,max_attempts)
VALUES
 ('community-signal-changed',1,'Community signal changed','Record an atomic signal switch.','vote.changed',10,0,5),
 ('community-signal-retracted',1,'Community signal retracted','Record a user-controlled retraction.','vote.retracted',10,0,5),
 ('referral-attributed',1,'Referral attributed','Record deterministic last-touch attribution.','referral.attributed',20,0,5),
 ('referral-qualified',1,'Referral qualified','Record qualification and notify the referrer.','referral.qualified',10,0,5),
 ('invitation-created',1,'Invitation created','Record secure invitation creation.','invitation.created',20,0,5),
 ('invitation-accepted',1,'Invitation accepted','Record idempotent invitation redemption.','invitation.accepted',10,0,5)
ON CONFLICT(workflow_key,version) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,event_type=EXCLUDED.event_type,enabled=true,updated_at=now();

INSERT INTO public.workflow_actions(workflow_id,action_key,action_type,action_order,configuration)
SELECT w.id,'metric','record_growth_event',10,jsonb_build_object('event_name',w.event_type)
FROM public.workflow_definitions w
WHERE w.workflow_key IN ('community-signal-changed','community-signal-retracted','referral-attributed','referral-qualified','invitation-created','invitation-accepted') AND w.version=1
ON CONFLICT(workflow_id,action_key) DO UPDATE SET action_type=EXCLUDED.action_type,configuration=EXCLUDED.configuration;

INSERT INTO public.workflow_actions(workflow_id,action_key,action_type,action_order,configuration)
SELECT w.id,'notify-referrer','create_notification',20,
  '{"message":"A referral qualified and its reward entitlement is ready.","channel":"in_app","scope_key":"referral_qualified","max_per_window":10,"window_seconds":86400}'::jsonb
FROM public.workflow_definitions w WHERE w.workflow_key='referral-qualified' AND w.version=1
ON CONFLICT(workflow_id,action_key) DO UPDATE SET action_type=EXCLUDED.action_type,configuration=EXCLUDED.configuration;
