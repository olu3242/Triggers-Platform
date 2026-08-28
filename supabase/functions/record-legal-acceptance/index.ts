import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface PolicyAcceptance {
  policy_key: string;
  policy_version?: string;
  label?: string;
}

interface RequestBody {
  policies: PolicyAcceptance[];
  acceptance_source?: string;
  acceptance_context?: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, unknown>;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ ok: false, error: 'Authentication required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Required Supabase function configuration is missing');
    }

    const token = authorization.slice('Bearer '.length);
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const {
      policies,
      acceptance_source,
      acceptance_context,
      ip_address,
      user_agent,
      metadata,
    }: RequestBody = await req.json();

    if (!Array.isArray(policies) || policies.length === 0) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'policies[] is required'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    const rows = policies.map((p: PolicyAcceptance) => ({
      user_id: authData.user.id,
      policy_key: p.policy_key,
      policy_version: p.policy_version || 'v1.0',
      accepted: true,
      acceptance_source: acceptance_source || 'ui',
      acceptance_context: acceptance_context || 'general',
      metadata: {
        ip_address: ip_address || null,
        user_agent: user_agent || null,
        label: p.label || null,
        ...metadata,
      },
    }));

    const { data, error } = await supabase
      .from('legal_policy_acknowledgements')
      .insert(rows)
      .select();

    if (error) throw error;

    return new Response(
      JSON.stringify({
        ok: true,
        records_created: data?.length || 0,
        acknowledgements: data
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    console.error('Error recording legal acceptance:', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
