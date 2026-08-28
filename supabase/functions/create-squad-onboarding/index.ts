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
    const { trigger_id, user_id, role_name, triggered_by } = await req.json();

    if (!trigger_id || !user_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id and user_id are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: trigger } = await supabase
      .from('innovation_triggers')
      .select('id, title, description')
      .eq('id', trigger_id)
      .single();

    const resolvedRole = role_name || 'Builder';

    const firstSteps = [
      `Review the trigger goal for ${trigger?.title || 'this trigger'}.`,
      `Confirm your role as ${resolvedRole}.`,
      'Introduce yourself in the squad discussion.',
      'Review current milestones and identify your first contribution.',
    ];

    await supabase.from('squad_onboarding').upsert(
      [
        {
          trigger_id,
          user_id,
          role_name: resolvedRole,
          welcome_message: `Welcome to the ${trigger?.title || 'trigger'} squad as ${resolvedRole}.`,
          first_steps: firstSteps,
          status: 'pending',
        },
      ],
      { onConflict: 'trigger_id,user_id' }
    );

    await supabase.from('notifications').insert([
      {
        user_id,
        message: `Welcome aboard. Your squad onboarding for ${trigger?.title || 'this trigger'} is ready.`,
      },
    ]);

    const assignResponse = await fetch(`${supabaseUrl}/functions/v1/assign-squad-tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        trigger_id,
        user_id,
        role_name: resolvedRole,
        triggered_by,
      }),
    });

    if (!assignResponse.ok) {
      console.error('Failed to assign squad tasks');
    }

    await supabase.from('automation_runs').insert([
      {
        job_key: 'create-squad-onboarding',
        category: 'squad',
        status: 'success',
        records_affected: 1,
        result_message: `Created squad onboarding for user ${user_id}.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        trigger_id,
        user_id,
        role_name: resolvedRole,
        first_steps: firstSteps,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Create squad onboarding error:', error);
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
