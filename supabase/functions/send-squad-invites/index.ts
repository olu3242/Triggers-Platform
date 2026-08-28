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
    const invitedBy = user!.id;
    const { trigger_id, limit = 5 } = await req.json();

    if (!trigger_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: candidates, error: candidatesError } = await supabase
      .from('squad_candidate_matches')
      .select('*')
      .eq('trigger_id', trigger_id)
      .eq('status', 'suggested')
      .order('match_score', { ascending: false })
      .limit(limit);

    if (candidatesError) throw candidatesError;

    const { data: trigger, error: triggerError } = await supabase
      .from('innovation_triggers')
      .select('id, title, submitted_by')
      .eq('id', trigger_id)
      .single();

    if (triggerError) throw triggerError;

    const { data: isAdmin } = await supabase.rpc('is_admin', { check_user_id: invitedBy });
    if (trigger.submitted_by !== invitedBy && !isAdmin) {
      throw new FunctionAuthError('Only the trigger owner or an admin can send squad invites', 403);
    }

    let invitesSent = 0;

    for (const candidate of candidates || []) {
      const { error: inviteError } = await supabase.from('squad_invites').upsert(
        {
          trigger_id,
          user_id: candidate.user_id,
          role_name: 'Builder',
          status: 'pending',
          invited_by: invitedBy,
        },
        { onConflict: 'trigger_id,user_id' }
      );

      if (inviteError) {
        console.error('Error creating invite:', inviteError);
        continue;
      }

      const { error: notifError } = await supabase.from('notifications').insert([
        {
          user_id: candidate.user_id,
          message: `You've been invited to join the ${trigger?.title || 'Trigger'} squad.`,
        },
      ]);

      if (notifError) {
        console.error('Error creating notification:', notifError);
      }

      const { error: updateError } = await supabase
        .from('squad_candidate_matches')
        .update({ status: 'invited' })
        .eq('id', candidate.id);

      if (updateError) {
        console.error('Error updating candidate status:', updateError);
      }

      invitesSent++;
    }

    await supabase
      .from('innovation_triggers')
      .update({ squad_status: invitesSent > 0 ? 'inviting' : 'matching' })
      .eq('id', trigger_id);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'send-squad-invites',
        category: 'squad',
        status: 'success',
        records_affected: invitesSent,
        result_message: `Sent ${invitesSent} squad invites.`,
        completed_at: new Date().toISOString(),
        triggered_by: invitedBy,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        invites_sent: invitesSent,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Send invites error:', error);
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
