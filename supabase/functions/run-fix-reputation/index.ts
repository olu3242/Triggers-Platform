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
        fix_key: 'recalculate-reputation',
        category: 'reputation',
        status: 'running',
        triggered_by: user.id
      })
      .select()
      .single();

    let recordsAffected = 0;

    const { data: users } = await supabase
      .from('users')
      .select('id');

    if (users) {
      for (const u of users) {
        let reputation = 0;

        const { data: receivedTriggers } = await supabase
          .from('trigger_votes')
          .select('id')
          .eq('user_id', u.id)
          .eq('vote_type', 'upward');

        reputation += (receivedTriggers?.length || 0) * 1;

        const { data: createdTriggers } = await supabase
          .from('innovation_triggers')
          .select('id')
          .eq('idea_id', `(SELECT id FROM ideas WHERE submitted_by = '${u.id}')`);

        reputation += (createdTriggers?.length || 0) * 100;

        const { data: squadContributions } = await supabase
          .from('squads')
          .select('id')
          .eq('user_id', u.id);

        reputation += (squadContributions?.length || 0) * 20;

        await supabase
          .from('users')
          .update({ reputation })
          .eq('id', u.id);

        recordsAffected++;
      }
    }

    if (fixRun) {
      await supabase
        .from('admin_fix_runs')
        .update({
          status: 'success',
          records_affected: recordsAffected,
          result_message: `Successfully recalculated reputation for ${recordsAffected} users`
        })
        .eq('id', fixRun.id);
    }

    const { data: allUsers } = await supabase
      .from('users')
      .select('id, reputation')
      .order('reputation', { ascending: false });

    if (allUsers) {
      let rank = 1;
      for (const u of allUsers) {
        await supabase
          .from('leaderboard')
          .upsert({
            user_id: u.id,
            reputation: u.reputation,
            rank
          }, { onConflict: 'user_id' });
        rank++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        recordsAffected,
        message: `Recalculated reputation for ${recordsAffected} users and rebuilt leaderboard`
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
