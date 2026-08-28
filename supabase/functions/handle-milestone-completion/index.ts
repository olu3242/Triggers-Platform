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
    const { milestone_id, triggered_by } = await req.json();

    if (!milestone_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'milestone_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: milestone } = await supabase
      .from('milestones')
      .select('*')
      .eq('id', milestone_id)
      .single();

    if (!milestone) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Milestone not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('milestones')
      .update({
        status: 'complete',
        completed_at: new Date().toISOString(),
      })
      .eq('id', milestone_id);

    await supabase.from('trigger_timeline').insert([
      {
        trigger_id: milestone.trigger_id,
        event_type: 'milestone_completed',
        message: `Milestone completed: ${milestone.title}.`,
      },
    ]);

    const generateResponse = await fetch(`${supabaseUrl}/functions/v1/generate-milestone-tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        trigger_id: milestone.trigger_id,
        milestone_id,
        triggered_by,
      }),
    });

    if (!generateResponse.ok) {
      console.error('Failed to generate milestone tasks');
    }

    await supabase.from('automation_runs').insert([
      {
        job_key: 'handle-milestone-completion',
        category: 'execution',
        status: 'success',
        records_affected: 1,
        result_message: `Completed milestone ${milestone.title} and triggered task generation.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        milestone_id,
        status: 'complete',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Handle milestone completion error:', error);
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
