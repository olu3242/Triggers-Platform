import { authenticateRequest, FunctionAuthError } from '../_shared/auth.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { user, service: supabase } = await authenticateRequest(req);
    const userId = user!.id;
    const { invite_id, response, message } = await req.json();

    if (!invite_id || !response) {
      return new Response(
        JSON.stringify({ ok: false, error: 'invite_id and response are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!['accepted', 'declined'].includes(response)) {
      return new Response(
        JSON.stringify({ ok: false, error: 'response must be accepted or declined' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: invite, error: inviteError } = await supabase
      .from('squad_invites')
      .select('*')
      .eq('id', invite_id)
      .eq('user_id', userId)
      .single();

    if (inviteError || !invite) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invite not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (invite.status !== 'pending') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invite has already been responded to' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('squad_invites')
      .update({
        status: response,
        responded_at: new Date().toISOString(),
        message: message || null,
      })
      .eq('id', invite_id);

    const { data: trigger } = await supabase
      .from('innovation_triggers')
      .select('id, title')
      .eq('id', invite.trigger_id)
      .single();

    const { data: respondingUser } = await supabase
      .from('users')
      .select('name, email')
      .eq('id', userId)
      .single();

    if (response === 'accepted') {
      const { error: squadError } = await supabase.from('squads').upsert(
        [
          {
            trigger_id: invite.trigger_id,
            user_id: invite.user_id,
            role: invite.role_name || 'Builder',
          },
        ],
        { onConflict: 'trigger_id,user_id' }
      );

      if (squadError) {
        console.error('Error creating squad membership:', squadError);
      }

      await supabase
        .from('squad_candidate_matches')
        .update({ status: 'joined' })
        .eq('trigger_id', invite.trigger_id)
        .eq('user_id', invite.user_id);

      await supabase.from('notifications').insert([
        {
          user_id: invite.invited_by,
          message: `${respondingUser?.name || 'A builder'} accepted the squad invite for ${trigger?.title || 'the trigger'}.`,
        },
      ]);

      await supabase.from('trigger_timeline').insert([
        {
          trigger_id: invite.trigger_id,
          event_type: 'squad_invite_accepted',
          message: `${respondingUser?.name || 'A builder'} accepted a squad invite and joined as ${invite.role_name || 'Builder'}.`,
        },
      ]);

      const onboardingResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/create-squad-onboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          trigger_id: invite.trigger_id,
          user_id: invite.user_id,
          role_name: invite.role_name || 'Builder',
          triggered_by: userId,
        }),
      });

      if (!onboardingResponse.ok) {
        console.error('Failed to create squad onboarding');
      }

      const auditResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-squad-completeness`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          trigger_id: invite.trigger_id,
          triggered_by: userId,
        }),
      });

      if (!auditResponse.ok) {
        console.error('Failed to audit squad completeness');
      }
    }

    if (response === 'declined') {
      await supabase
        .from('squad_candidate_matches')
        .update({ status: 'declined' })
        .eq('trigger_id', invite.trigger_id)
        .eq('user_id', invite.user_id);

      await supabase.from('notifications').insert([
        {
          user_id: invite.invited_by,
          message: `${respondingUser?.name || 'A builder'} declined the squad invite for ${trigger?.title || 'the trigger'}.`,
        },
      ]);

      await supabase.from('trigger_timeline').insert([
        {
          trigger_id: invite.trigger_id,
          event_type: 'squad_invite_declined',
          message: 'A builder declined a squad invite.',
        },
      ]);
    }

    await supabase.from('automation_runs').insert([
      {
        job_key: 'respond-squad-invite',
        category: 'squad',
        status: 'success',
        records_affected: 1,
        result_message: `Squad invite ${response}.`,
        completed_at: new Date().toISOString(),
        triggered_by: userId,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        invite_id,
        response,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Squad invite response error:', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: error instanceof FunctionAuthError ? error.status : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
