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
    const { triggered_by } = await req.json().catch(() => ({}));

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: partners } = await supabase
      .from('partner_profiles')
      .select('id, partner_type, regions, countries, focus_areas, active');

    const { data: matches } = await supabase
      .from('routing_matches')
      .select('*, partner:partner_profiles(id, partner_type, regions, countries, focus_areas)');

    const rows = matches || [];

    const byPartnerType: Record<string, { total: number; interested: number }> = {};
    const byRoutingStatus: Record<string, number> = {};

    for (const row of rows) {
      const partnerType = row.partner?.partner_type || 'unknown';
      if (!byPartnerType[partnerType]) {
        byPartnerType[partnerType] = { total: 0, interested: 0 };
      }
      byPartnerType[partnerType].total += 1;
      if (row.partner_response === 'interested') {
        byPartnerType[partnerType].interested += 1;
      }

      const status = row.partner_response || row.outcome_status || 'waiting';
      byRoutingStatus[status] = (byRoutingStatus[status] || 0) + 1;
    }

    const snapshotRows: any[] = [];

    for (const [key, value] of Object.entries(byPartnerType)) {
      const rate =
        value.total > 0 ? Number(((value.interested / value.total) * 100).toFixed(2)) : 0;
      snapshotRows.push({
        snapshot_type: 'partner_type',
        snapshot_key: key,
        metric_value: rate,
        metadata: {
          total: value.total,
          interested: value.interested,
          metric: 'interest_rate',
        },
      });
    }

    for (const [key, value] of Object.entries(byRoutingStatus)) {
      snapshotRows.push({
        snapshot_type: 'response_status',
        snapshot_key: key,
        metric_value: value,
        metadata: {
          metric: 'count',
        },
      });
    }

    if (snapshotRows.length > 0) {
      await supabase.from('routing_analytics_snapshots').insert(snapshotRows);
    }

    await supabase.from('automation_runs').insert([
      {
        job_key: 'build-routing-intelligence-snapshot',
        category: 'analytics',
        status: 'success',
        records_affected: snapshotRows.length,
        result_message: `Built ${snapshotRows.length} routing intelligence snapshots.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        snapshots_created: snapshotRows.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Build routing intelligence snapshot error:', error);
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
