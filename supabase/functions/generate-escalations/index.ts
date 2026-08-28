import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function hoursSince(dateValue: string | null | undefined) {
  if (!dateValue) return 0;
  const then = new Date(dateValue).getTime();
  const now = Date.now();
  return Math.floor((now - then) / (1000 * 60 * 60));
}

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

    const { data: rules } = await supabase
      .from("sla_rules")
      .select("*")
      .eq("active", true);

    const ruleMap = new Map((rules || []).map((r: any) => [r.entity_type, r]));

    let created = 0;

    const { data: approvals } = await supabase
      .from("approval_requests")
      .select("*")
      .in("status", ["pending", "validated"]);

    for (const row of approvals || []) {
      const rule: any = ruleMap.get("approval_request");
      if (!rule) continue;

      const ageHours = hoursSince(row.created_at);
      if (ageHours < rule.escalation_hours) continue;

      const { data: existing } = await supabase
        .from("escalations")
        .select("id")
        .eq("entity_type", "approval_request")
        .eq("entity_id", row.id)
        .eq("escalation_type", "approval_overdue")
        .in("status", ["open", "acknowledged"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("escalations").insert([{
          escalation_type: "approval_overdue",
          entity_type: "approval_request",
          entity_id: row.id,
          severity: rule.severity,
          title: `Approval overdue: ${row.approval_type}`,
          message: `Approval request ${row.id} has exceeded SLA.`,
          assigned_role: rule.escalation_target_role,
          status: "open",
        }]);
        created++;
      }
    }

    const { data: actions } = await supabase
      .from("action_items")
      .select("*")
      .in("status", ["open", "in_progress", "blocked"]);

    for (const row of actions || []) {
      const rule: any = ruleMap.get("action_item");
      if (!rule) continue;

      const blockedTooLong =
        row.status === "blocked" && hoursSince(row.created_at) >= rule.escalation_hours;

      const overdue =
        row.due_date &&
        new Date(row.due_date).getTime() < Date.now() &&
        ["open", "in_progress", "blocked"].includes(row.status);

      if (!blockedTooLong && !overdue) continue;

      const { data: existing } = await supabase
        .from("escalations")
        .select("id")
        .eq("entity_type", "action_item")
        .eq("entity_id", row.id)
        .eq("escalation_type", "action_blocked")
        .in("status", ["open", "acknowledged"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("escalations").insert([{
          escalation_type: "action_blocked",
          entity_type: "action_item",
          entity_id: row.id,
          severity: rule.severity,
          title: `Action needs attention: ${row.title}`,
          message: overdue ? "Action item is overdue." : "Action item remains blocked beyond SLA.",
          assigned_role: rule.escalation_target_role,
          assigned_user_id: row.assigned_to || null,
          status: "open",
        }]);
        created++;
      }
    }

    const { data: routingMatches } = await supabase
      .from("routing_matches")
      .select("*")
      .in("status", ["selected", "contacted"]);

    for (const row of routingMatches || []) {
      const rule: any = ruleMap.get("routing_match");
      if (!rule) continue;

      const missed =
        row.follow_up_at &&
        new Date(row.follow_up_at).getTime() < Date.now() &&
        !row.partner_response;

      if (!missed) continue;

      const { data: existing } = await supabase
        .from("escalations")
        .select("id")
        .eq("entity_type", "routing_match")
        .eq("entity_id", row.id)
        .eq("escalation_type", "routing_followup_missed")
        .in("status", ["open", "acknowledged"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("escalations").insert([{
          escalation_type: "routing_followup_missed",
          entity_type: "routing_match",
          entity_id: row.id,
          severity: rule.severity,
          title: "Routing follow-up missed",
          message: "A routing match follow-up date has passed without response.",
          assigned_role: rule.escalation_target_role,
          assigned_user_id: row.dispatched_by || null,
          status: "open",
        }]);
        created++;
      }
    }

    const { data: riskAlerts } = await supabase
      .from("portfolio_risk_alerts")
      .select("*")
      .eq("status", "open")
      .eq("severity", "critical");

    for (const row of riskAlerts || []) {
      const rule: any = ruleMap.get("portfolio_risk_alert");
      if (!rule) continue;

      const ageHours = hoursSince(row.created_at);
      if (ageHours < rule.escalation_hours) continue;

      const { data: existing } = await supabase
        .from("escalations")
        .select("id")
        .eq("entity_type", "portfolio_risk_alert")
        .eq("entity_id", row.id)
        .eq("escalation_type", "risk_unresolved")
        .in("status", ["open", "acknowledged"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("escalations").insert([{
          escalation_type: "risk_unresolved",
          entity_type: "portfolio_risk_alert",
          entity_id: row.id,
          severity: rule.severity,
          title: row.title || "Critical risk unresolved",
          message: row.message || "A critical portfolio risk alert remains unresolved.",
          assigned_role: rule.escalation_target_role,
          status: "open",
        }]);
        created++;
      }
    }

    await supabase.from("automation_runs").insert([{
      job_key: "generate-escalations",
      category: "sla",
      status: "success",
      records_affected: created,
      result_message: `Generated ${created} escalations.`,
      completed_at: new Date().toISOString(),
      triggered_by: triggered_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, escalations_created: created }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
