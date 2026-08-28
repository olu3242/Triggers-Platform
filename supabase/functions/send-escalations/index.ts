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
    const { triggered_by } = await req.json().catch(() => ({}));

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: openEscalations } = await supabase
      .from("escalations")
      .select("*")
      .eq("status", "open")
      .limit(100);

    let sent = 0;

    for (const row of openEscalations || []) {
      if (!row.assigned_user_id) continue;

      await supabase.from("notifications").insert([{
        user_id: row.assigned_user_id,
        message: row.message || row.title,
      }]);

      await supabase.from("escalation_activity").insert([{
        escalation_id: row.id,
        action_type: "notified",
        notes: "Escalation notification sent.",
        created_by: triggered_by || null,
      }]);

      sent++;
    }

    await supabase.from("automation_runs").insert([{
      job_key: "send-escalations",
      category: "sla",
      status: "success",
      records_affected: sent,
      result_message: `Sent ${sent} escalation notifications.`,
      completed_at: new Date().toISOString(),
      triggered_by: triggered_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, escalations_notified: sent }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
