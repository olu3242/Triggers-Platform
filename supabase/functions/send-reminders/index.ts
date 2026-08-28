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

    const { data: reminders } = await supabase
      .from("reminders")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100);

    let sent = 0;

    for (const reminder of reminders || []) {
      if (!reminder.user_id) continue;

      await supabase.from("notifications").insert([{
        user_id: reminder.user_id,
        message: reminder.message || reminder.title,
      }]);

      await supabase
        .from("reminders")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
        })
        .eq("id", reminder.id);

      await supabase.from("reminder_activity").insert([{
        reminder_id: reminder.id,
        action_type: "sent",
        notes: "Reminder notification sent.",
        created_by: triggered_by || null,
      }]);

      sent++;
    }

    await supabase.from("automation_runs").insert([{
      job_key: "send-reminders",
      category: "reminders",
      status: "success",
      records_affected: sent,
      result_message: `Sent ${sent} reminders.`,
      completed_at: new Date().toISOString(),
      triggered_by: triggered_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, reminders_sent: sent }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
