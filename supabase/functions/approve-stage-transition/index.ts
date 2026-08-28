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

    const targetStage = requestRow.validation_summary?.target_stage;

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
        .update({ approval_status: 'rejected' })
        .eq('id', requestRow.entity_id);

      return new Response(
        JSON.stringify({ ok: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const executeRes = await fetch(`${supabaseUrl}/functions/v1/handle-stage-transition`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        trigger_id: requestRow.entity_id,
        new_stage: targetStage,
        triggered_by: reviewed_by,
      }),
    });

    const executeJson = await executeRes.json().catch(() => ({}));

    if (!executeRes.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: executeJson?.error || 'Stage execution failed',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabase
      .from('innovation_triggers')
      .update({ approval_status: 'executed' })
      .eq('id', requestRow.entity_id);

    await supabase
      .from('approval_requests')
      .update({ status: 'executed' })
      .eq('id', approval_request_id);

    return new Response(
      JSON.stringify({ ok: true, status: 'executed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Approve stage transition error:', error);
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
