import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

type CheckItem = {
  check_key: string;
  check_status: 'passed' | 'warning' | 'failed';
  message: string;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { trigger_id, routing_type, requested_by } = await req.json();

    if (!trigger_id || !routing_type) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id and routing_type are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: trigger } = await supabase
      .from('innovation_triggers')
      .select('*')
      .eq('id', trigger_id)
      .single();

    if (!trigger) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Trigger not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const checks: CheckItem[] = [];

    if ((trigger.title || '').trim().length > 0) {
      checks.push({
        check_key: 'title_exists',
        check_status: 'passed',
        message: 'Trigger title exists.',
      });
    } else {
      checks.push({
        check_key: 'title_exists',
        check_status: 'failed',
        message: 'Trigger title is missing.',
      });
    }

    if ((trigger.description || '').trim().length >= 40) {
      checks.push({
        check_key: 'description_exists',
        check_status: 'passed',
        message: 'Trigger description is sufficient.',
      });
    } else {
      checks.push({
        check_key: 'description_exists',
        check_status: 'warning',
        message: 'Trigger description is short.',
      });
    }

    if (routing_type === 'funding') {
      if (trigger.funding_ready === true) {
        checks.push({
          check_key: 'funding_ready',
          check_status: 'passed',
          message: 'Trigger is funding-ready.',
        });
      } else {
        checks.push({
          check_key: 'funding_ready',
          check_status: 'failed',
          message: 'Trigger is not funding-ready.',
        });
      }
    }

    if (routing_type === 'public_sector' || routing_type === 'governance') {
      if (trigger.governance_review_needed === true) {
        checks.push({
          check_key: 'governance_ready',
          check_status: 'passed',
          message: 'Trigger is governance-ready.',
        });
      } else {
        checks.push({
          check_key: 'governance_ready',
          check_status: 'warning',
          message: 'Trigger is not marked governance-ready.',
        });
      }
    }

    const failedCount = checks.filter((c) => c.check_status === 'failed').length;
    const warningCount = checks.filter((c) => c.check_status === 'warning').length;
    const validationStatus =
      failedCount > 0 ? 'failed' : warningCount > 0 ? 'warning' : 'passed';

    const { data: approvalRequest, error } = await supabase
      .from('approval_requests')
      .insert([
        {
          entity_type: 'trigger',
          entity_id: trigger_id,
          approval_type: 'partner_routing',
          status: failedCount > 0 ? 'pending' : 'validated',
          requested_by,
          validation_summary: {
            routing_type,
            validation_status: validationStatus,
            failed_count: failedCount,
            warning_count: warningCount,
          },
        },
      ])
      .select()
      .single();

    if (error) throw error;

    await supabase.from('approval_request_checks').insert(
      checks.map((check) => ({
        approval_request_id: approvalRequest.id,
        check_key: check.check_key,
        check_status: check.check_status,
        message: check.message,
      }))
    );

    await supabase
      .from('innovation_triggers')
      .update({
        validation_status: validationStatus,
        approval_status: 'pending',
        routing_status: 'pending',
      })
      .eq('id', trigger_id);

    return new Response(
      JSON.stringify({
        ok: true,
        approval_request_id: approvalRequest.id,
        checks,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Validate partner routing error:', error);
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
