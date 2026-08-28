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
    const { trigger_id, milestone_id, triggered_by } = await req.json();

    if (!trigger_id || !milestone_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id and milestone_id are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const [{ data: trigger }, { data: milestone }, { data: squadMembers }] = await Promise.all([
      supabase.from('innovation_triggers').select('id, title, stage').eq('id', trigger_id).single(),
      supabase.from('milestones').select('*').eq('id', milestone_id).single(),
      supabase.from('squads').select('*').eq('trigger_id', trigger_id),
    ]);

    if (!milestone) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Milestone not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: templates } = await supabase
      .from('milestone_task_templates')
      .select('*')
      .eq('active', true)
      .eq('milestone_title', milestone.title)
      .eq('trigger_stage', trigger?.stage || 'validation');

    let createdCount = 0;

    for (const template of templates || []) {
      let assignedUserId: string | null = null;

      if (template.role_name) {
        const roleMatch = (squadMembers || []).find(
          (member: any) =>
            (member.role || '').toLowerCase() === (template.role_name || '').toLowerCase()
        );

        if (roleMatch) {
          assignedUserId = roleMatch.user_id;
        }
      }

      const { data: existing } = await supabase
        .from('squad_tasks')
        .select('id')
        .eq('trigger_id', trigger_id)
        .eq('milestone_id', milestone_id)
        .eq('title', template.title)
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from('squad_tasks').insert([
          {
            trigger_id,
            milestone_id,
            assigned_user_id: assignedUserId,
            role_name: template.role_name || 'Builder',
            title: template.title,
            description: template.description,
            status: 'open',
            priority: template.priority || 'medium',
            task_type: 'stage_based',
            source: 'system',
            onboarding_linked: false,
          },
        ]);

        if (assignedUserId) {
          await supabase.from('notifications').insert([
            {
              user_id: assignedUserId,
              message: `A new milestone task was assigned to you for ${trigger?.title || 'this trigger'}.`,
            },
          ]);
        }

        createdCount++;
      }
    }

    await supabase
      .from('milestones')
      .update({
        task_generation_status: 'generated',
      })
      .eq('id', milestone_id);

    await supabase.from('trigger_timeline').insert([
      {
        trigger_id,
        event_type: 'milestone_tasks_generated',
        message: `Tasks were generated for milestone: ${milestone.title}.`,
      },
    ]);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'generate-milestone-tasks',
        category: 'execution',
        status: 'success',
        records_affected: createdCount,
        result_message: `Generated ${createdCount} tasks for milestone ${milestone.title}.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        milestone_id,
        created_tasks: createdCount,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Generate milestone tasks error:', error);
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
