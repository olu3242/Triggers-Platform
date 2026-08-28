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
    const { approval_request_id, reviewed_by, approval_notes, approve } = await req.json();

    if (!approval_request_id || !reviewed_by || typeof approve !== 'boolean') {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'approval_request_id, reviewed_by, and approve are required',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: requestRow } = await supabase
      .from('approval_requests')
      .select('*')
      .eq('id', approval_request_id)
      .single();

    if (!requestRow) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Approval request not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('approval_requests')
      .update({
        status: approve ? 'approved' : 'rejected',
        reviewed_by,
        approval_notes: approval_notes || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', approval_request_id);

    if (!approve) {
      await supabase
        .from('innovation_triggers')
        .update({
          approval_status: 'rejected',
          routing_status: 'not_requested',
        })
        .eq('id', requestRow.entity_id);

      return new Response(
        JSON.stringify({ ok: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const routingType = requestRow.validation_summary?.routing_type || 'funding';

    const { data: trigger } = await supabase
      .from('innovation_triggers')
      .select('*')
      .eq('id', requestRow.entity_id)
      .single();

    const { data: partners } = await supabase
      .from('partner_profiles')
      .select('*')
      .eq('active', true);

    const { data: routingRequest } = await supabase
      .from('routing_requests')
      .insert([
        {
          trigger_id: requestRow.entity_id,
          routing_type: routingType,
          status: 'approved',
          requested_by: requestRow.requested_by,
          reviewed_by,
          routing_score: 0,
          routing_reason: 'Approved for routing.',
        },
      ])
      .select()
      .single();

    let createdMatches = 0;

    for (const partner of partners || []) {
      let score = 0;
      const reasons: string[] = [];

      const triggerCategory = (trigger?.category || '').toLowerCase();
      const partnerFocus = (partner.focus_areas || []).map((f: string) => f.toLowerCase());

      if (
        partnerFocus.some(
          (f: string) => triggerCategory.includes(f) || f.includes(triggerCategory)
        )
      ) {
        score += 30;
        reasons.push('focus area match');
      }

      if (routingType === 'funding' && trigger?.funding_ready) {
        score += 15;
        reasons.push('funding-ready');
      }

      if (
        (routingType === 'governance' || routingType === 'public_sector') &&
        trigger?.governance_review_needed
      ) {
        score += 15;
        reasons.push('governance-ready');
      }

      if (score > 0) {
        await supabase.from('routing_matches').insert([
          {
            routing_request_id: routingRequest.id,
            partner_id: partner.id,
            match_score: score,
            match_reason: reasons.join(', '),
            status: 'suggested',
          },
        ]);
        createdMatches++;
      }
    }

    await supabase
      .from('innovation_triggers')
      .update({
        approval_status: 'executed',
        routing_status: 'approved',
        routed_at: new Date().toISOString(),
      })
      .eq('id', requestRow.entity_id);

    await supabase.from('activity_feed').insert([
      {
        type: 'partner_routing_approved',
        entity_id: requestRow.entity_id,
        message: 'Trigger approved for partner/sponsor routing.',
      },
    ]);

    await supabase.from('trigger_timeline').insert([
      {
        trigger_id: requestRow.entity_id,
        event_type: 'partner_routing_approved',
        message: `Partner routing approved. ${createdMatches} routing matches created.`,
      },
    ]);

    await supabase
      .from('approval_requests')
      .update({ status: 'executed' })
      .eq('id', approval_request_id);

    return new Response(
      JSON.stringify({
        ok: true,
        status: 'executed',
        routing_request_id: routingRequest.id,
        matches_created: createdMatches,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Approve partner routing error:', error);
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
