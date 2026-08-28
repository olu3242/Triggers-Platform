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

const allowedTransitions: Record<string, string[]> = {
  validation: ['pilot'],
  pilot: ['growth'],
  growth: ['deployment'],
  deployment: [],
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { trigger_id, target_stage, requested_by } = await req.json();

    if (!trigger_id || !target_stage) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id and target_stage are required' }),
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
        supabase.from('milestones').select('*').eq('trigger_id', trigger_id),
        supabase.from('squads').select('*').eq('trigger_id', trigger_id),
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
    const currentStage = trigger.stage || 'validation';
    const validNextStages = allowedTransitions[currentStage] || [];

    if (validNextStages.includes(target_stage)) {
      checks.push({
        check_key: 'stage_path_valid',
        check_status: 'passed',
        message: `Transition from ${currentStage} to ${target_stage} is allowed.`,
      });
    } else {
      checks.push({
        check_key: 'stage_path_valid',
        check_status: 'failed',
        message: `Transition from ${currentStage} to ${target_stage} is not allowed.`,
      });
    }

    const completedMilestones = (milestones || []).filter(
      (m: any) => m.status === 'complete'
    ).length;

    if (completedMilestones >= 1) {
      checks.push({
        check_key: 'milestones_progressed',
        check_status: 'passed',
        message: 'At least one milestone is completed.',
      });
    } else {
      checks.push({
        check_key: 'milestones_progressed',
        check_status: 'warning',
        message: 'No completed milestones found yet.',
      });
    }

    if ((squadMembers || []).length >= 1) {
      checks.push({
        check_key: 'squad_present',
        check_status: 'passed',
        message: 'Squad members are present.',
      });
    } else {
      checks.push({
        check_key: 'squad_present',
        check_status: 'warning',
        message: 'No squad members found.',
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
          approval_type: 'stage_transition',
          status: failedCount > 0 ? 'pending' : 'validated',
          requested_by,
          validation_summary: {
            current_stage: currentStage,
            target_stage,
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
    console.error('Validate stage transition error:', error);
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
