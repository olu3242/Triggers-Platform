import { authenticateRequest, FunctionAuthError, requireAdmin } from '../_shared/auth.ts';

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
    const { user, service: authenticatedService } = await authenticateRequest(req);
    await requireAdmin(authenticatedService, user);
    const reviewedBy = user!.id;
    const { approval_request_id, approval_notes, approve } = await req.json();

    if (!approval_request_id || typeof approve !== 'boolean') {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'approval_request_id and approve are required',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = authenticatedService;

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
        reviewed_by: reviewedBy,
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
        triggered_by: reviewedBy,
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
        status: error instanceof FunctionAuthError ? error.status : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
