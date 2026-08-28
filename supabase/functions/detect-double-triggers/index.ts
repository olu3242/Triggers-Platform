import "jsr:@supabase/functions-js/edge-runtime.d.ts";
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
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const threshold = 2000;

    const { data: ideas, error: ideasError } = await supabase
      .from("ideas")
      .select("id, title, conviction_score, is_double_triggered, submitted_by")
      .gte("conviction_score", threshold)
      .eq("is_double_triggered", false);

    if (ideasError) throw ideasError;

    const activated = [];

    for (const idea of ideas || []) {
      const now = new Date().toISOString();

      await supabase
        .from("ideas")
        .update({
          is_double_triggered: true,
          double_trigger_at: now,
          prime_time_status: "scheduled"
        })
        .eq("id", idea.id);

      await supabase
        .from("idea_conviction")
        .update({
          is_double_triggered: true,
          double_trigger_at: now
        })
        .eq("idea_id", idea.id);

      const primeTimeStart = new Date();
      primeTimeStart.setHours(primeTimeStart.getHours() + 1);

      const primeTimeEnd = new Date(primeTimeStart);
      primeTimeEnd.setHours(primeTimeEnd.getHours() + 1);

      await supabase
        .from("prime_time_events")
        .insert({
          idea_id: idea.id,
          scheduled_at: primeTimeStart.toISOString(),
          status: "scheduled"
        });

      await supabase
        .from("notifications")
        .insert({
          user_id: idea.submitted_by,
          message: `🚀 Double Trigger Activated! "${idea.title}" has reached Prime Time and will be spotlighted in 1 hour.`,
          type: "double_trigger",
          idea_id: idea.id
        });

      const { data: voters } = await supabase
        .from("idea_votes")
        .select("user_id")
        .eq("idea_id", idea.id);

      for (const voter of voters || []) {
        if (voter.user_id !== idea.submitted_by) {
          await supabase
            .from("notifications")
            .insert({
              user_id: voter.user_id,
              message: `🔥 An idea you voted for has reached Double Trigger: "${idea.title}"`,
              type: "double_trigger",
              idea_id: idea.id
            });
        }
      }

      activated.push({
        id: idea.id,
        title: idea.title,
        conviction_score: idea.conviction_score
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        activated: activated.length,
        ideas: activated,
        message: `${activated.length} Double Trigger(s) activated`
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error detecting double triggers:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
