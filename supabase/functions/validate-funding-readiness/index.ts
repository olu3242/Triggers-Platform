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
    const { trigger_id, requested_by } = await req.json();

    if (!trigger_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const [{ data: trigger }, { data: milestones }, { data: squadMembers }] =
      await Promise.all([
        supabase.from('innovation_triggers').select('*').eq('id', trigger_id).single(),
        supabase.from('milestones').select('id').eq('trigger_id', trigger_id),
        supabase.from('squads').select('id').eq('trigger_id', trigger_id),
      ]);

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

    if (['pilot', 'growth', 'deployment'].includes(trigger.stage || '')) {
      checks.push({
        check_key: 'stage_allowed',
        check_status: 'passed',
        message: `Trigger is in ${trigger.stage} stage.`,
      });
    } else {
      checks.push({
        check_key: 'stage_allowed',
        check_status: 'failed',
        message: 'Trigger is not yet in a funding-eligible stage.',
      });
    }

    if ((trigger.funding_goal || 0) > 0) {
      checks.push({
        check_key: 'funding_goal_exists',
        check_status: 'passed',
        message: 'Funding goal is set.',
      });
    } else {
      checks.push({
        check_key: 'funding_goal_exists',
        check_status: 'failed',
        message: 'Funding goal is missing.',
      });
    }

    if ((trigger.description || '').trim().length >= 40) {
      checks.push({
        check_key: 'description_quality',
        check_status: 'passed',
        message: 'Description is sufficient.',
      });
    } else {
      checks.push({
        check_key: 'description_quality',
        check_status: 'warning',
        message: 'Description is short and may need improvement.',
      });
    }

    if ((milestones || []).length >= 1) {
      checks.push({
        check_key: 'milestone_exists',
        check_status: 'passed',
        message: 'At least one milestone exists.',
      });
    } else {
      checks.push({
        check_key: 'milestone_exists',
        check_status: 'failed',
        message: 'No milestones found.',
      });
    }

    if ((squadMembers || []).length >= 1) {
      checks.push({
        check_key: 'squad_exists',
        check_status: 'passed',
        message: 'Squad members are present.',
      });
    } else {
      checks.push({
        check_key: 'squad_exists',
        check_status: 'warning',
        message: 'No squad members found yet.',
      });
    }

    const failedCount = checks.filter((c) => c.check_status === 'failed').length;
    const warningCount = checks.filter((c) => c.check_status === 'warning').length;

    const validationStatus =
      failedCount > 0 ? 'failed' : warningCount > 0 ? 'warning' : 'passed';

    const { data: approvalRequest, error: approvalError } = await supabase
      .from('approval_requests')
      .insert([
        {
          entity_type: 'trigger',
          entity_id: trigger_id,
          approval_type: 'funding_readiness',
          status: failedCount > 0 ? 'pending' : 'validated',
          requested_by,
          validation_summary: {
            validation_status: validationStatus,
            failed_count: failedCount,
            warning_count: warningCount,
          },
        },
      ])
      .select()
      .single();

    if (approvalError) throw approvalError;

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
      })
      .eq('id', trigger_id);

    return new Response(
      JSON.stringify({
        ok: true,
        approval_request_id: approvalRequest.id,
        validation_status: validationStatus,
        checks,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Validate funding readiness error:', error);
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
