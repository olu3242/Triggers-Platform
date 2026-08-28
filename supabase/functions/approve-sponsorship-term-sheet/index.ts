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
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ ok: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { term_sheet_id, approve, approval_notes } = await req.json();

    if (!term_sheet_id || typeof approve !== "boolean") {
      return new Response(
        JSON.stringify({ ok: false, error: "term_sheet_id and approve are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase
      .from("sponsorship_term_sheet_approvals")
      .update({
        approval_status: approve ? "approved" : "rejected",
        approved_by: user.id,
        approval_notes: approval_notes || null,
        approved_at: new Date().toISOString(),
      })
      .eq("term_sheet_id", term_sheet_id);

    await supabase
      .from("sponsorship_term_sheets")
      .update({
        status: approve ? "approved" : "rejected",
        approved_at: approve ? new Date().toISOString() : null,
      })
      .eq("id", term_sheet_id);

    await supabase.from("automation_runs").insert([{
      job_key: "approve-sponsorship-term-sheet",
      category: "sponsorship",
      status: "success",
      records_affected: 1,
      result_message: `Term sheet ${approve ? 'approved' : 'rejected'}`,
      completed_at: new Date().toISOString(),
      triggered_by: user.id,
    }]);

    return new Response(
      JSON.stringify({ ok: true, status: approve ? "approved" : "rejected" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
