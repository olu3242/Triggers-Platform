import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function daysBetween(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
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

    const now = new Date();

    const [
      { data: actions },
      { data: approvals },
      { data: routingMatches },
      { data: squadTasks }
    ] = await Promise.all([
      supabase.from("action_items").select("*").in("status", ["open", "in_progress", "blocked"]),
      supabase.from("approval_requests").select("*").in("status", ["pending", "validated"]),
      supabase.from("routing_matches").select("*").in("status", ["selected", "contacted"]),
      supabase.from("squad_tasks").select("*").in("status", ["open", "in_progress"]),
    ]);

    let created = 0;

    for (const item of actions || []) {
      if (!item.due_date || !item.assigned_to) continue;

      const due = new Date(item.due_date);
      const delta = daysBetween(due, now);

      let reminderType: string | null = null;
      let priority = "medium";
      let title = "";
      let message = "";

      if (delta <= 2 && delta >= 0) {
        reminderType = "action_due";
        title = `Action due soon: ${item.title}`;
        message = `Your action item is due on ${due.toLocaleString()}.`;
      } else if (delta < 0) {
        reminderType = "action_overdue";
        priority = "high";
        title = `Overdue action: ${item.title}`;
        message = `Your action item is overdue and needs attention.`;
      }

      if (!reminderType) continue;

      const { data: existing } = await supabase
        .from("reminders")
        .select("id")
        .eq("entity_type", "action_item")
        .eq("entity_id", item.id)
        .eq("reminder_type", reminderType)
        .in("status", ["pending", "sent", "escalated"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("reminders").insert([{
          reminder_type: reminderType,
          entity_type: "action_item",
          entity_id: item.id,
          user_id: item.assigned_to,
          title,
          message,
          due_at: item.due_date,
          priority,
        }]);
        created++;
      }
    }

    for (const approval of approvals || []) {
      const createdAt = new Date(approval.created_at);
      const ageDays = daysBetween(now, createdAt);

      if (ageDays < 2) continue;

      const reminderType = ageDays >= 4 ? "approval_overdue" : "approval_due";
      const title = reminderType === "approval_overdue"
        ? `Overdue approval: ${approval.approval_type}`
        : `Approval pending: ${approval.approval_type}`;
      const message = `Approval request ${approval.id} is awaiting review.`;

      const reviewerId = approval.reviewed_by || approval.requested_by;
      if (!reviewerId) continue;

      const { data: existing } = await supabase
        .from("reminders")
        .select("id")
        .eq("entity_type", "approval_request")
        .eq("entity_id", approval.id)
        .eq("reminder_type", reminderType)
        .in("status", ["pending", "sent", "escalated"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("reminders").insert([{
          reminder_type: reminderType,
          entity_type: "approval_request",
          entity_id: approval.id,
          user_id: reviewerId,
          title,
          message,
          due_at: approval.created_at,
          priority: reminderType === "approval_overdue" ? "high" : "medium",
        }]);
        created++;
      }
    }

    for (const match of routingMatches || []) {
      if (!match.follow_up_at || !match.dispatched_by) continue;

      const followUp = new Date(match.follow_up_at);
      const delta = daysBetween(followUp, now);

      if (delta > 1) continue;

      const reminderType = "routing_follow_up";
      const title = delta < 0 ? "Overdue routing follow-up" : "Routing follow-up due";
      const message = "A routing match follow-up needs attention.";

      const { data: existing } = await supabase
        .from("reminders")
        .select("id")
        .eq("entity_type", "routing_match")
        .eq("entity_id", match.id)
        .eq("reminder_type", reminderType)
        .in("status", ["pending", "sent", "escalated"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("reminders").insert([{
          reminder_type: reminderType,
          entity_type: "routing_match",
          entity_id: match.id,
          user_id: match.dispatched_by,
          title,
          message,
          due_at: match.follow_up_at,
          priority: delta < 0 ? "high" : "medium",
        }]);
        created++;
      }
    }

    for (const task of squadTasks || []) {
      if (!task.due_date || !task.assigned_user_id) continue;

      const due = new Date(task.due_date);
      const delta = daysBetween(due, now);

      let reminderType: string | null = null;
      let title = "";
      let message = "";

      if (delta <= 1 && delta >= 0) {
        reminderType = "squad_task_due";
        title = `Squad task due soon: ${task.title}`;
        message = "Your squad task is due soon.";
      } else if (delta < 0) {
        reminderType = "squad_task_overdue";
        title = `Overdue squad task: ${task.title}`;
        message = "Your squad task is overdue.";
      }

      if (!reminderType) continue;

      const { data: existing } = await supabase
        .from("reminders")
        .select("id")
        .eq("entity_type", "squad_task")
        .eq("entity_id", task.id)
        .eq("reminder_type", reminderType)
        .in("status", ["pending", "sent", "escalated"])
        .limit(1)
        .maybeSingle();

      if (!existing) {
        await supabase.from("reminders").insert([{
          reminder_type: reminderType,
          entity_type: "squad_task",
          entity_id: task.id,
          user_id: task.assigned_user_id,
          title,
          message,
          due_at: task.due_date,
          priority: reminderType === "squad_task_overdue" ? "high" : "medium",
        }]);
        created++;
      }
    }

    await supabase.from("automation_runs").insert([{
      job_key: "generate-reminders",
      category: "reminders",
      status: "success",
      records_affected: created,
      result_message: `Generated ${created} reminders.`,
      completed_at: new Date().toISOString(),
      triggered_by: triggered_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, reminders_created: created }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
