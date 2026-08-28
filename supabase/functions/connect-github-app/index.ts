import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ ok: false, error: "Missing authorization" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ ok: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { external_account_id, external_username, auth_reference } = await req.json();

    const { data: existing } = await supabase
      .from("connected_code_accounts")
      .select("*")
      .eq("user_id", user.id)
      .eq("provider_key", "github")
      .maybeSingle();

    let account;

    if (existing) {
      const { data: updated } = await supabase
        .from("connected_code_accounts")
        .update({
          external_account_id,
          external_username,
          auth_reference,
          status: "connected",
        })
        .eq("id", existing.id)
        .select()
        .single();

      account = updated;
    } else {
      const { data: inserted } = await supabase
        .from("connected_code_accounts")
        .insert([{
          user_id: user.id,
          provider_key: "github",
          external_account_id,
          external_username,
          auth_reference,
          status: "connected",
        }])
        .select()
        .single();

      account = inserted;
    }

    await supabase.from("ide_audit_logs").insert([{
      user_id: user.id,
      action_type: "connect_github_account",
      message: `Connected GitHub account: ${external_username}`,
      metadata: { external_account_id, external_username },
    }]);

    return new Response(
      JSON.stringify({ ok: true, account }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
