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

    if (requestRow.approval_type !== 'funding_readiness') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Wrong approval type' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (requestRow.status === 'approved' || requestRow.status === 'executed') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Request already processed' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const newStatus = approve ? 'approved' : 'rejected';

    await supabase
      .from('approval_requests')
      .update({
        status: newStatus,
        reviewed_by,
        approval_notes: approval_notes || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', approval_request_id);

    if (approve) {
      await supabase
        .from('innovation_triggers')
        .update({
          funding_ready: true,
          approval_status: 'approved',
        })
        .eq('id', requestRow.entity_id);

      await supabase.from('activity_feed').insert([
        {
          type: 'funding_ready_approved',
          entity_id: requestRow.entity_id,
          message: 'Trigger funding readiness has been approved.',
        },
      ]);

      await supabase.from('trigger_timeline').insert([
        {
          trigger_id: requestRow.entity_id,
          event_type: 'funding_ready_approved',
          message:
            'Funding readiness was approved and the trigger can now be surfaced appropriately.',
        },
      ]);

      await supabase
        .from('approval_requests')
        .update({ status: 'executed' })
        .eq('id', approval_request_id);
    } else {
      await supabase
        .from('innovation_triggers')
        .update({
          approval_status: 'rejected',
        })
        .eq('id', requestRow.entity_id);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        approval_request_id,
        status: approve ? 'executed' : 'rejected',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Approve funding readiness error:', error);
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
