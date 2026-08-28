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

    const { term_sheet_id } = await req.json();

    if (!term_sheet_id) {
      return new Response(
        JSON.stringify({ ok: false, error: "term_sheet_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: termSheet } = await supabase
      .from("sponsorship_term_sheets")
      .select("*, sponsorship_term_sheet_approvals(*)")
      .eq("id", term_sheet_id)
      .single();

    if (!termSheet) {
      return new Response(
        JSON.stringify({ ok: false, error: "Term sheet not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (termSheet.status !== "approved") {
      return new Response(
        JSON.stringify({ ok: false, error: "Can only issue approved term sheets" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase
      .from("sponsorship_term_sheets")
      .update({
        status: "issued",
      })
      .eq("id", term_sheet_id);

    const { data: dealRoom } = await supabase
      .from("sponsorship_deal_rooms")
      .select("*")
      .eq("commitment_id", termSheet.commitment_id)
      .maybeSingle();

    if (dealRoom) {
      const updatedSummary = {
        ...dealRoom.summary,
        term_sheet_issued: true,
        term_sheet_id: term_sheet_id,
        issued_at: new Date().toISOString(),
      };

      await supabase
        .from("sponsorship_deal_rooms")
        .update({
          summary: updatedSummary,
        })
        .eq("id", dealRoom.id);
    }

    await supabase.from("automation_runs").insert([{
      job_key: "issue-sponsorship-term-sheet",
      category: "sponsorship",
      status: "success",
      records_affected: 1,
      result_message: `Term sheet issued for commitment ${termSheet.commitment_id}`,
      completed_at: new Date().toISOString(),
      triggered_by: user.id,
    }]);

    return new Response(
      JSON.stringify({ ok: true, status: "issued" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
