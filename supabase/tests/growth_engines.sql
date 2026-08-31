BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET search_path=public,extensions;
SELECT plan(30);

SELECT has_table('public','growth_command_receipts','growth commands have durable receipts');
SELECT has_table('public','growth_integrity_events','integrity decisions are auditable');
SELECT has_table('public','referral_codes','opaque referral codes are durable');
SELECT has_table('public','referral_reward_entitlements','reward entitlements are durable');
SELECT has_function('public','cast_community_signal',ARRAY['uuid','text','text'],'atomic signal command exists');
SELECT has_function('public','redeem_growth_invitation',ARRAY['text','text','text'],'invitation redemption command exists');

INSERT INTO auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
VALUES
 ('11000000-0000-0000-0000-000000000001','authenticated','authenticated','growth-a@example.test','test',now(),'{}','{"name":"Growth A"}'),
 ('11000000-0000-0000-0000-000000000002','authenticated','authenticated','growth-b@example.test','test',now(),'{}','{"name":"Growth B"}');
INSERT INTO public.users(id,email,name,role,status) VALUES
 ('11000000-0000-0000-0000-000000000001','growth-a@example.test','Growth A','citizen','active'),
 ('11000000-0000-0000-0000-000000000002','growth-b@example.test','Growth B','citizen','active')
ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email,status='active';
INSERT INTO public.ideas(id,title,description,category,submitted_by,status)
VALUES('21000000-0000-0000-0000-000000000001','Growth fixture','A deterministic growth fixture.','civic','11000000-0000-0000-0000-000000000001','submitted');
INSERT INTO public.innovation_triggers(id,idea_id,title,description,stage)
VALUES('31000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','Growth Trigger','Invitation fixture','validation');

SELECT set_config('request.jwt.claim.role','authenticated',true);
SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000002',true);
SELECT is(public.cast_community_signal('21000000-0000-0000-0000-000000000001','upward','vote-b-first-0001')->>'action','cast','first signal is cast');
SELECT is((SELECT upward_triggers FROM public.ideas WHERE id='21000000-0000-0000-0000-000000000001'),1,'upward counter follows authoritative rows');
SELECT is(public.cast_community_signal('21000000-0000-0000-0000-000000000001','try_again','vote-b-switch-001')->>'action','changed','signal switches atomically');
SELECT is((SELECT format('%s,%s,%s',upward_triggers,try_again_triggers,momentum_score)
  FROM public.ideas WHERE id='21000000-0000-0000-0000-000000000001'),'0,1,-1','switch updates all counters without drift');
SELECT is(public.cast_community_signal('21000000-0000-0000-0000-000000000001','try_again','vote-b-switch-001')->>'duplicate','true','command retry is idempotent');
SELECT is(public.retract_community_signal('21000000-0000-0000-0000-000000000001','vote-b-retract-01')->>'action','retracted','signal retracts');
SELECT is((SELECT format('%s,%s,%s',upward_triggers,try_again_triggers,momentum_score)
  FROM public.ideas WHERE id='21000000-0000-0000-0000-000000000001'),'0,0,0','retraction leaves no negative counters');
SELECT is((SELECT count(*)::integer FROM public.domain_events WHERE event_type IN('vote.upward_cast','vote.changed','vote.retracted')),3,'signal events are emitted once per material command');
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$INSERT INTO public.trigger_votes(user_id,idea_id,vote_type) VALUES('11000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000001','upward')$$,
  '42501',NULL,'authenticated clients cannot bypass the signal command');
RESET ROLE;

SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000001',true);
CREATE TEMP TABLE growth_code AS SELECT public.get_or_create_referral_code() code;
SELECT matches((SELECT code FROM growth_code),'^TRG-[A-F0-9]{16}$','referral code is opaque and non-UUID');
SELECT is(public.get_or_create_referral_code(),(SELECT code FROM growth_code),'referral code generation is stable');
SELECT is(public.attribute_referral((SELECT code FROM growth_code),'self-ref-0001')->>'reason','self_referral','self-referral is blocked');

SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000002',true);
SELECT is(public.attribute_referral((SELECT code FROM growth_code),'attribute-b-0001')->>'attributed','true','valid referral is attributed');
SELECT is(public.attribute_referral((SELECT code FROM growth_code),'attribute-b-0002')->>'duplicate','true','only one attribution is permitted');

SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000001',true);
CREATE TEMP TABLE growth_invite AS
SELECT public.create_growth_invitation('31000000-0000-0000-0000-000000000001','growth-b@example.test','member',24,'invite-create-001') result;
SELECT ok(length((SELECT result->>'token' FROM growth_invite))=64,'invitation returns a high-entropy token once');
SELECT ok((SELECT token_hash IS NOT NULL AND token_hash<>(SELECT result->>'token' FROM growth_invite) FROM public.invites WHERE id=((SELECT result->>'invitationId' FROM growth_invite))::uuid),'only the invitation hash is persisted');
SELECT throws_ok(
  $$SELECT public.create_growth_invitation('31000000-0000-0000-0000-000000000001','growth-b@example.test','admin',24,'invite-admin-0001')$$,
  '42501','Requested invitation role is not permitted','invites cannot escalate roles');

SELECT is(public.redeem_growth_invitation((SELECT result->>'token' FROM growth_invite),'squad_membership','invite-wrong-user')->>'accepted','false','recipient-bound invitation rejects the sender account');

SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000002',true);
SELECT is(public.redeem_growth_invitation(repeat('0',64),'squad_membership','invite-invalid-001')->>'accepted','false','invalid token fails with a safe result');
SELECT is(public.redeem_growth_invitation((SELECT result->>'token' FROM growth_invite),'squad_membership','invite-redeem-01')->>'accepted','true','recipient redeems purpose-bound invite');
SELECT is((SELECT count(*)::integer FROM public.squads WHERE trigger_id='31000000-0000-0000-0000-000000000001' AND user_id='11000000-0000-0000-0000-000000000002'),1,'redemption creates membership exactly once');
SELECT is(public.redeem_growth_invitation((SELECT result->>'token' FROM growth_invite),'squad_membership','invite-redeem-01')->>'duplicate','true','redemption retry returns the canonical receipt');

SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000001',true);
CREATE TEMP TABLE revoked_invite AS SELECT public.create_growth_invitation('31000000-0000-0000-0000-000000000001','growth-b@example.test','member',24,'invite-revoked-create') result;
DO $$ BEGIN PERFORM public.revoke_growth_invitation(((SELECT result->>'invitationId' FROM revoked_invite))::uuid); END $$;
CREATE TEMP TABLE expired_invite AS SELECT public.create_growth_invitation('31000000-0000-0000-0000-000000000001','growth-b@example.test','member',24,'invite-expired-create') result;
UPDATE public.invites SET expires_at=now()-interval '1 minute' WHERE id=((SELECT result->>'invitationId' FROM expired_invite))::uuid;
SELECT set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000002',true);
SELECT is(public.redeem_growth_invitation((SELECT result->>'token' FROM revoked_invite),'squad_membership','invite-revoked-redeem')->>'accepted','false','revoked invitation cannot be redeemed');
SELECT is(public.redeem_growth_invitation((SELECT result->>'token' FROM expired_invite),'squad_membership','invite-expired-redeem')->>'accepted','false','expired invitation cannot be redeemed');

SELECT * FROM finish();
ROLLBACK;
