import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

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
    const { trigger_id, triggered_by } = await req.json();

    if (!trigger_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const [rolesResult, squadResult, triggerResult] = await Promise.all([
      supabase.from('squad_required_roles').select('*').eq('trigger_id', trigger_id).eq('required', true),
      supabase.from('squads').select('*').eq('trigger_id', trigger_id),
      supabase.from('innovation_triggers').select('id, title').eq('id', trigger_id).single(),
    ]);

    const requiredRoles = rolesResult.data || [];
    const squadMembers = squadResult.data || [];
    const trigger = triggerResult.data;

    if (rolesResult.error) throw rolesResult.error;
    if (squadResult.error) throw squadResult.error;
    if (triggerResult.error) throw triggerResult.error;

    const requiredCount = requiredRoles.length;
    const filledCount = squadMembers.length;
    const complete = filledCount >= requiredCount && requiredCount > 0;

    const { error: updateError } = await supabase
      .from('innovation_triggers')
      .update({
        squad_roles_filled: filledCount,
        squad_status: complete ? 'complete' : filledCount > 0 ? 'forming' : 'open',
      })
      .eq('id', trigger_id);

    if (updateError) throw updateError;

    if (complete) {
      const { error: timelineError } = await supabase.from('trigger_timeline').insert([
        {
          trigger_id,
          event_type: 'squad_complete',
          message: 'Squad formation complete. Core roles have been filled.',
        },
      ]);

      if (timelineError) {
        console.error('Error creating timeline event:', timelineError);
      }
    }

    await supabase.from('automation_runs').insert([
      {
        job_key: 'audit-squad-completeness',
        category: 'squad',
        status: 'success',
        records_affected: 1,
        result_message: `Squad audit completed for ${trigger?.title || trigger_id}.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        required_roles: requiredCount,
        roles_filled: filledCount,
        squad_complete: complete,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Squad audit error:', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
