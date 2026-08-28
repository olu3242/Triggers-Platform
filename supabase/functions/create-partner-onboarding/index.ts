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

    const { data: partner } = await supabase
      .from('partner_profiles')
      .select('*')
      .eq('id', partner_id)
      .single();

    if (!partner) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Partner not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const onboardingSteps = [
      'Complete your partner profile',
      'Add your primary contact',
      'Confirm focus areas and geography',
      'Define funding range or collaboration scope',
      'Upload supporting documents if needed',
      'Submit for internal review',
    ];

    await supabase.from('partner_onboarding').upsert(
      [
        {
          partner_id,
          welcome_message: `Welcome to TRIGGERS, ${partner.name}. Complete onboarding to begin receiving matched opportunities.`,
          onboarding_steps: onboardingSteps,
          status: 'pending',
        },
      ],
      { onConflict: 'partner_id' }
    );

    await supabase
      .from('partner_profiles')
      .update({
        onboarding_status: 'started',
      })
      .eq('id', partner_id);

    await supabase.from('partner_activity').insert([
      {
        partner_id,
        action_type: 'onboarding_created',
        notes: 'Partner onboarding was initialized.',
        created_by: triggered_by || null,
      },
    ]);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'create-partner-onboarding',
        category: 'partners',
        status: 'success',
        records_affected: 1,
        result_message: 'Partner onboarding created.',
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        partner_id,
        onboarding_steps: onboardingSteps,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Create partner onboarding error:', error);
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
