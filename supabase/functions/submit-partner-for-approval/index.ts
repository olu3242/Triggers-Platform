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
    const { partner_id, requested_by } = await req.json();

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

    const [{ data: partner }, { data: contacts }] = await Promise.all([
      supabase.from('partner_profiles').select('*').eq('id', partner_id).single(),
      supabase.from('partner_contacts').select('*').eq('partner_id', partner_id),
    ]);

    if (!partner) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Partner not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const checks: CheckItem[] = [];

    if ((partner.name || '').trim().length > 0) {
      checks.push({
        check_key: 'name_exists',
        check_status: 'passed',
        message: 'Partner name is present.',
      });
    } else {
      checks.push({
        check_key: 'name_exists',
        check_status: 'failed',
        message: 'Partner name is missing.',
      });
    }

    if ((partner.partner_type || '').trim().length > 0) {
      checks.push({
        check_key: 'partner_type_exists',
        check_status: 'passed',
        message: 'Partner type is set.',
      });
    } else {
      checks.push({
        check_key: 'partner_type_exists',
        check_status: 'failed',
        message: 'Partner type is missing.',
      });
    }

    if ((partner.focus_areas || []).length > 0) {
      checks.push({
        check_key: 'focus_areas',
        check_status: 'passed',
        message: 'Focus areas are defined.',
      });
    } else {
      checks.push({
        check_key: 'focus_areas',
        check_status: 'warning',
        message: 'Focus areas are not defined yet.',
      });
    }

    if ((partner.regions || []).length > 0 || (partner.countries || []).length > 0) {
      checks.push({
        check_key: 'geography',
        check_status: 'passed',
        message: 'Geographic coverage is set.',
      });
    } else {
      checks.push({
        check_key: 'geography',
        check_status: 'warning',
        message: 'Geographic coverage is missing.',
      });
    }

    if ((contacts || []).length > 0) {
      checks.push({
        check_key: 'contact_exists',
        check_status: 'passed',
        message: 'At least one partner contact exists.',
      });
    } else {
      checks.push({
        check_key: 'contact_exists',
        check_status: 'failed',
        message: 'No partner contact found.',
      });
    }

    const failedCount = checks.filter((c) => c.check_status === 'failed').length;
    const warningCount = checks.filter((c) => c.check_status === 'warning').length;
    const validationStatus =
      failedCount > 0 ? 'failed' : warningCount > 0 ? 'warning' : 'passed';

    const { data: requestRow, error } = await supabase
      .from('approval_requests')
      .insert([
        {
          entity_type: 'partner',
          entity_id: partner_id,
          approval_type: 'partner_onboarding',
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

    if (error) throw error;

    await supabase.from('approval_request_checks').insert(
      checks.map((check) => ({
        approval_request_id: requestRow.id,
        check_key: check.check_key,
        check_status: check.check_status,
        message: check.message,
      }))
    );

    await supabase
      .from('partner_profiles')
      .update({
        validation_status: validationStatus,
        approval_status: 'pending',
        onboarding_status: 'submitted',
      })
      .eq('id', partner_id);

    await supabase.from('partner_activity').insert([
      {
        partner_id,
        action_type: 'submitted_for_approval',
        notes: 'Partner submitted for internal approval.',
        created_by: requested_by || null,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        approval_request_id: requestRow.id,
        validation_status: validationStatus,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Submit partner for approval error:', error);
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
