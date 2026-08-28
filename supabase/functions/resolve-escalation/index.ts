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
    const { escalation_id, status = "resolved", notes, updated_by } = await req.json();

    if (!escalation_id) {
      return new Response(
        JSON.stringify({ ok: false, error: "escalation_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const allowed = ["acknowledged", "resolved", "dismissed"];
    if (!allowed.includes(status)) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid status" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const patch: Record<string, unknown> = { status };
    if (status === "acknowledged") patch.acknowledged_at = new Date().toISOString();
    if (status === "resolved" || status === "dismissed") patch.resolved_at = new Date().toISOString();

    await supabase
      .from("escalations")
      .update(patch)
      .eq("id", escalation_id);

    await supabase.from("escalation_activity").insert([{
      escalation_id,
      action_type: status,
      notes: notes || `Escalation marked ${status}.`,
      created_by: updated_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, escalation_id, status }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
