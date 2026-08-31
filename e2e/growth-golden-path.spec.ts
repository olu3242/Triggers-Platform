import { expect, test } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const required = ['E2E_BASE_URL','E2E_SUPABASE_URL','E2E_SUPABASE_ANON_KEY','E2E_SUPABASE_SERVICE_ROLE_KEY'] as const;
const enabled = process.env.E2E_ALLOW_MUTATIONS === 'true'
  && process.env.E2E_GROWTH_ISOLATED === 'true'
  && required.every((name) => Boolean(process.env[name]));

test.describe('isolated Growth Engine golden path', () => {
  test.skip(!enabled, 'Requires an explicitly isolated, mutation-enabled hosted E2E environment.');

  test('two users complete voting, referral, reward, and invitation flows', async () => {
    const base = new URL(process.env.E2E_BASE_URL!);
    expect(base.hostname).not.toBe('app.triggersplatform.com');

    const url = process.env.E2E_SUPABASE_URL!;
    const anon = process.env.E2E_SUPABASE_ANON_KEY!;
    const admin = createClient(url, process.env.E2E_SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const nonce = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const password = `E2e-${crypto.randomUUID()}!aA1`;
    const emailA = `growth-a-${nonce}@example.test`;
    const emailB = `growth-b-${nonce}@example.test`;
    const createdUsers: string[] = [];
    const createdIdeas: string[] = [];
    let triggerId = '';

    const userClient = async (email: string): Promise<SupabaseClient> => {
      const client = createClient(url, anon, { auth: { persistSession: false } });
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return client;
    };

    try {
      for (const [email, name] of [[emailA,'Growth A'],[emailB,'Growth B']] as const) {
        const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
        if (error) throw error;
        createdUsers.push(data.user.id);
      }
      const [idA,idB] = createdUsers;
      const [clientA,clientB] = await Promise.all([userClient(emailA),userClient(emailB)]);

      const { data: idea, error: ideaError } = await clientA.from('ideas').insert({ title:`Growth E2E ${nonce}`,description:'Isolated deterministic growth certification.',category:'civic',submitted_by:idA,status:'submitted' }).select('id').single();
      if (ideaError) throw ideaError;
      createdIdeas.push(idea.id);

      const cast = await clientB.rpc('cast_community_signal',{p_idea_id:idea.id,p_signal:'upward',p_idempotency_key:`e2e-cast-${nonce}`});
      expect(cast.error).toBeNull();
      const switched = await clientB.rpc('cast_community_signal',{p_idea_id:idea.id,p_signal:'try_again',p_idempotency_key:`e2e-switch-${nonce}`});
      expect(switched.data.action).toBe('changed');
      const retracted = await clientB.rpc('retract_community_signal',{p_idea_id:idea.id,p_idempotency_key:`e2e-retract-${nonce}`});
      expect(retracted.data.action).toBe('retracted');

      const code = await clientA.rpc('get_or_create_referral_code');
      expect(code.data).toMatch(/^TRG-[A-F0-9]{16}$/);
      const attributed = await clientB.rpc('attribute_referral',{p_code:code.data,p_idempotency_key:`e2e-ref-${nonce}`});
      expect(attributed.data.attributed).toBe(true);
      const { data: ideaB, error: ideaBError } = await clientB.from('ideas').insert({title:`Qualified E2E ${nonce}`,description:'First valid idea qualifies a verified referral.',category:'civic',submitted_by:idB,status:'submitted'}).select('id').single();
      if (ideaBError) throw ideaBError;
      createdIdeas.push(ideaB.id);
      const reward = await admin.from('referral_reward_entitlements').select('id').eq('beneficiary_id',idA).single();
      expect(reward.error).toBeNull();

      const { data: trigger, error: triggerError } = await admin.from('innovation_triggers').insert({idea_id:idea.id,title:`Invite E2E ${nonce}`,description:'Secure invite fixture',stage:'validation'}).select('id').single();
      if (triggerError) throw triggerError;
      triggerId = trigger.id;
      const invitation = await clientA.rpc('create_growth_invitation',{p_trigger_id:triggerId,p_recipient_email:emailB,p_role_name:'member',p_expires_in_hours:1,p_idempotency_key:`e2e-invite-${nonce}`});
      expect(invitation.data.token).toHaveLength(64);
      const redemption = await clientB.rpc('redeem_growth_invitation',{p_token:invitation.data.token,p_purpose:'squad_membership',p_idempotency_key:`e2e-redeem-${nonce}`});
      expect(redemption.data.accepted).toBe(true);
      const membership = await admin.from('squads').select('id',{count:'exact'}).eq('trigger_id',triggerId).eq('user_id',idB);
      expect(membership.count).toBe(1);
    } finally {
      if (triggerId) await admin.from('innovation_triggers').delete().eq('id',triggerId);
      for (const id of createdIdeas) await admin.from('ideas').delete().eq('id',id);
      for (const id of createdUsers.reverse()) await admin.auth.admin.deleteUser(id);
    }
  });
});
