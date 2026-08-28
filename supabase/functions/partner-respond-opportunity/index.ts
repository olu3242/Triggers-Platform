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
    const { routing_match_id, partner_response, partner_response_notes, user_id } =
      await req.json();

    if (!routing_match_id || !partner_response || !user_id) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'routing_match_id, partner_response, and user_id are required',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const allowed = ['interested', 'declined', 'request_follow_up'];
    if (!allowed.includes(partner_response)) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid partner_response' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: match } = await supabase
      .from('routing_matches')
      .select('*')
      .eq('id', routing_match_id)
      .single();

    if (!match) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Routing match not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('routing_matches')
      .update({
        partner_response,
        partner_response_at: new Date().toISOString(),
        partner_response_notes: partner_response_notes || null,
        outcome_status:
          partner_response === 'interested'
            ? 'accepted'
            : partner_response === 'declined'
            ? 'declined'
            : 'follow_up_due',
      })
      .eq('id', routing_match_id);

    await supabase.from('routing_activity').insert([
      {
        routing_match_id,
        action_type: 'partner_response',
        notes: `Partner responded: ${partner_response}. ${partner_response_notes || ''}`,
        created_by: user_id,
      },
    ]);

    await fetch(`${supabaseUrl}/functions/v1/calculate-partner-performance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        partner_id: match.partner_id,
        triggered_by: user_id,
      }),
    });

    return new Response(
      JSON.stringify({ ok: true, partner_response }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Partner respond opportunity error:', error);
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
