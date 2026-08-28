import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function avg(numbers: number[]) {
  if (!numbers.length) return 0;
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { partner_id, triggered_by } = await req.json();

    if (!partner_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'partner_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: matches } = await supabase
      .from('routing_matches')
      .select('*')
      .eq('partner_id', partner_id);

    const rows = matches || [];

    const totalMatches = rows.length;
    const totalContacted = rows.filter(
      (r: any) => r.status === 'contacted' || r.contacted_at
    ).length;
    const totalInterested = rows.filter((r: any) => r.partner_response === 'interested').length;
    const totalDeclined = rows.filter((r: any) => r.partner_response === 'declined').length;
    const totalFollowUp = rows.filter(
      (r: any) => r.partner_response === 'request_follow_up'
    ).length;

    const acceptedBase = totalInterested + totalDeclined + totalFollowUp;
    const acceptanceRate =
      acceptedBase > 0 ? Number(((totalInterested / acceptedBase) * 100).toFixed(2)) : 0;

    const responseHours: number[] = [];

    for (const row of rows) {
      if (row.contacted_at && row.partner_response_at) {
        const contacted = new Date(row.contacted_at).getTime();
        const responded = new Date(row.partner_response_at).getTime();
        const hours = (responded - contacted) / (1000 * 60 * 60);
        if (hours >= 0) responseHours.push(hours);
      }
    }

    const avgResponseHours = Number(avg(responseHours).toFixed(2));

    await supabase.from('partner_performance_metrics').upsert(
      [
        {
          partner_id,
          total_matches: totalMatches,
          total_contacted: totalContacted,
          total_interested: totalInterested,
          total_declined: totalDeclined,
          total_follow_up: totalFollowUp,
          acceptance_rate: acceptanceRate,
          avg_response_hours: avgResponseHours,
          last_calculated_at: new Date().toISOString(),
        },
      ],
      { onConflict: 'partner_id' }
    );

    await supabase.from('automation_runs').insert([
      {
        job_key: 'calculate-partner-performance',
        category: 'analytics',
        status: 'success',
        records_affected: 1,
        result_message: `Updated partner performance metrics for ${partner_id}.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        partner_id,
        total_matches: totalMatches,
        acceptance_rate: acceptanceRate,
        avg_response_hours: avgResponseHours,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Calculate partner performance error:', error);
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
