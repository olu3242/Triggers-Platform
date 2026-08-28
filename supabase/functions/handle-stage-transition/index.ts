import { authenticateRequest, FunctionAuthError, requireAdmin } from '../_shared/auth.ts';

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
    const identity = await authenticateRequest(req, true);
    if (!identity.internal) await requireAdmin(identity.service, identity.user);
    const { trigger_id, new_stage, triggered_by } = await req.json();
    const triggeredBy = identity.user?.id || triggered_by;

    if (!trigger_id || !new_stage) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id and new_stage are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabase = identity.service;

    const { data: trigger } = await supabase
      .from('innovation_triggers')
      .select('*')
      .eq('id', trigger_id)
      .single();

    if (!trigger) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Trigger not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('innovation_triggers')
      .update({
        previous_stage: trigger.stage,
        stage: new_stage,
        stage_changed_at: new Date().toISOString(),
        stage_transition_status: 'processing',
      })
      .eq('id', trigger_id);

    const { data: templates } = await supabase
      .from('stage_milestone_templates')
      .select('*')
      .eq('trigger_stage', new_stage)
      .eq('active', true)
      .order('priority', { ascending: true });

    let milestonesCreated = 0;

    for (const template of templates || []) {
      const { data: existing } = await supabase
        .from('milestones')
        .select('id')
        .eq('trigger_id', trigger_id)
        .eq('title', template.title)
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from('milestones').insert([
          {
            trigger_id,
            title: template.title,
            description: template.description,
            status: 'open',
            stage_name: new_stage,
            task_generation_status: 'pending',
          },
        ]);
        milestonesCreated++;
      }
    }

    if (['pilot', 'growth', 'deployment'].includes(new_stage)) {
      await supabase
        .from('innovation_triggers')
        .update({ funding_ready: true })
        .eq('id', trigger_id);
    }

    if (['growth', 'deployment'].includes(new_stage)) {
      await supabase
        .from('innovation_triggers')
        .update({ governance_review_needed: true })
        .eq('id', trigger_id);
    }

    await supabase.from('trigger_timeline').insert([
      {
        trigger_id,
        event_type: 'stage_transition',
        message: `Trigger moved from ${trigger.stage || 'unknown'} to ${new_stage}.`,
      },
    ]);

    await supabase.from('activity_feed').insert([
      {
        type: 'stage_transition',
        entity_id: trigger_id,
        message: `${trigger.title} moved to the ${new_stage} stage.`,
      },
    ]);

    if (trigger.submitted_by) {
      await supabase.from('notifications').insert([
        {
          user_id: trigger.submitted_by,
          message: `Your trigger "${trigger.title}" has entered the ${new_stage} stage.`,
        },
      ]);
    }

    const { data: squadMembers } = await supabase
      .from('squads')
      .select('user_id')
      .eq('trigger_id', trigger_id);

    for (const member of squadMembers || []) {
      await supabase.from('notifications').insert([
        {
          user_id: member.user_id,
          message: `Your squad trigger "${trigger.title}" has moved to the ${new_stage} stage.`,
        },
      ]);
    }

    await supabase
      .from('innovation_triggers')
      .update({ stage_transition_status: 'completed' })
      .eq('id', trigger_id);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'handle-stage-transition',
        category: 'execution',
        status: 'success',
        records_affected: milestonesCreated,
        result_message: `Stage transition to ${new_stage} completed with ${milestonesCreated} milestones created.`,
        completed_at: new Date().toISOString(),
        triggered_by: triggeredBy,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        trigger_id,
        new_stage,
        milestones_created: milestonesCreated,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Handle stage transition error:', error);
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
