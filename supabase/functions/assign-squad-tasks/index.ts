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
      .select('id, title, stage')
      .eq('id', trigger_id)
      .single();

    const resolvedRole = role_name || 'Builder';
    const stage = trigger?.stage || 'validation';

    const { data: templates } = await supabase
      .from('squad_task_templates')
      .select('*')
      .eq('active', true)
      .eq('trigger_stage', stage)
      .or(`role_name.eq.${resolvedRole},role_name.eq.Builder`);

    let createdCount = 0;

    for (const template of templates || []) {
      const { data: existing } = await supabase
        .from('squad_tasks')
        .select('id')
        .eq('trigger_id', trigger_id)
        .eq('assigned_user_id', user_id)
        .eq('title', template.title)
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from('squad_tasks').insert([
          {
            trigger_id,
            assigned_user_id: user_id,
            role_name: resolvedRole,
            title: template.title,
            description: template.description,
            status: 'open',
            priority: template.priority || 'medium',
            task_type: 'starter',
            source: 'system',
            onboarding_linked: true,
          },
        ]);

        createdCount++;
      }
    }

    await supabase.from('notifications').insert([
      {
        user_id,
        message: `You have ${createdCount} new squad task${createdCount === 1 ? '' : 's'} for ${trigger?.title || 'this trigger'}.`,
      },
    ]);

    await supabase.from('trigger_timeline').insert([
      {
        trigger_id,
        event_type: 'squad_tasks_assigned',
        message: `Starter tasks were assigned to a squad member (${resolvedRole}).`,
      },
    ]);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'assign-squad-tasks',
        category: 'squad',
        status: 'success',
        records_affected: createdCount,
        result_message: `Assigned ${createdCount} squad tasks.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        created_tasks: createdCount,
        role_name: resolvedRole,
        trigger_stage: stage,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Assign squad tasks error:', error);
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
