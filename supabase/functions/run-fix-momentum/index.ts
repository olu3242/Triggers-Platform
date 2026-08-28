import { createClient } from 'npm:@supabase/supabase-js@2';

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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (userData?.role !== 'admin') {
      throw new Error('Admin access required');
    }

    const { data: fixRun } = await supabase
      .from('admin_fix_runs')
      .insert({
        fix_key: 'recalculate-momentum',
        category: 'momentum',
        status: 'running',
        triggered_by: user.id
      })
      .select()
      .single();

    let recordsAffected = 0;
    const fixItems = [];

    const { data: ideas } = await supabase
      .from('ideas')
      .select('id, upward_triggers, try_again_triggers');

    if (ideas) {
      for (const idea of ideas) {
        const momentumScore = (idea.upward_triggers * 2) - idea.try_again_triggers;

        await supabase
          .from('ideas')
          .update({ momentum_score: momentumScore })
          .eq('id', idea.id);

        recordsAffected++;
        fixItems.push({
          fix_run_id: fixRun?.id,
          entity_type: 'idea',
          entity_id: idea.id,
          action_taken: `Recalculated momentum score to ${momentumScore}`,
          status: 'success'
        });
      }
    }

    if (fixItems.length > 0 && fixRun) {
      await supabase.from('admin_fix_run_items').insert(fixItems);
    }

    if (fixRun) {
      await supabase
        .from('admin_fix_runs')
        .update({
          status: 'success',
          records_affected: recordsAffected,
          result_message: `Successfully recalculated momentum for ${recordsAffected} ideas`
        })
        .eq('id', fixRun.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        recordsAffected,
        message: `Recalculated momentum for ${recordsAffected} ideas`
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
