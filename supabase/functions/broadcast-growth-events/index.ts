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

    const { event_type, idea_id } = await req.json();

    const { data: idea } = await supabase
      .from("ideas")
      .select("*, sector:innovation_sectors(name)")
      .eq("id", idea_id)
      .single();

    if (!idea) {
      throw new Error("Idea not found");
    }

    const events = [];

    if (event_type === "new_idea") {
      const shareMessage = `🚀 New Idea on Triggers\n\n${idea.title}\n\nHelp validate this idea and join the builder squad.\n\nView idea → triggers.ai/ideas/${idea.id}`;

      events.push({
        type: "social_share",
        platform: "twitter",
        message: shareMessage
      });

      await supabase
        .from("notifications")
        .insert({
          user_id: idea.submitted_by,
          message: `Your idea "${idea.title}" has been published! Share it to gain votes.`,
          type: "idea_published",
          idea_id: idea.id
        });
    }

    if (event_type === "rising_conviction") {
      const { data: conviction } = await supabase
        .from("idea_conviction")
        .select("*")
        .eq("idea_id", idea_id)
        .single();

      if (conviction && conviction.trend === "rising") {
        const alertMessage = `📈 Idea Gaining Traction\n\n${idea.title}\nConviction Score: ${conviction.conviction_score}\n\nView idea → triggers.ai/ideas/${idea.id}`;

        events.push({
          type: "rising_alert",
          message: alertMessage
        });

        const { data: followers } = await supabase
          .from("sector_followers")
          .select("user_id")
          .eq("sector_id", idea.sector_id);

        for (const follower of followers || []) {
          await supabase
            .from("notifications")
            .insert({
              user_id: follower.user_id,
              message: `An idea in ${idea.sector?.name} is gaining traction: "${idea.title}"`,
              type: "rising_idea",
              idea_id: idea.id
            });
        }
      }
    }

    if (event_type === "double_trigger") {
      const broadcastMessage = `🚀 DOUBLE TRIGGER ACTIVATED\n\n${idea.title}\n\nConviction Score: ${idea.conviction_score}\nPrime Time Pitch starting soon!\n\nWatch live → triggers.ai/prime-time/${idea.id}`;

      events.push({
        type: "double_trigger_broadcast",
        platform: "all",
        message: broadcastMessage
      });

      const { data: investors } = await supabase
        .from("users")
        .select("id")
        .eq("role", "investor");

      for (const investor of investors || []) {
        await supabase
          .from("notifications")
          .insert({
            user_id: investor.id,
            message: `🎯 Investment Opportunity: "${idea.title}" has reached Double Trigger with ${idea.conviction_score} conviction score.`,
            type: "investor_alert",
            idea_id: idea.id
          });
      }
    }

    if (event_type === "builder_recruitment") {
      const recruitmentMessage = `🛠️ Builders Needed\n\n${idea.title}\n\nJoin the squad and bring this idea to life.\n\nJoin squad → triggers.ai/ideas/${idea.id}/squad`;

      events.push({
        type: "builder_recruitment",
        message: recruitmentMessage
      });

      const { data: builders } = await supabase
        .from("users")
        .select("id")
        .eq("role", "builder");

      for (const builder of builders || []) {
        await supabase
          .from("notifications")
          .insert({
            user_id: builder.id,
            message: `Builder opportunity: "${idea.title}" is looking for team members.`,
            type: "builder_opportunity",
            idea_id: idea.id
          });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        events_generated: events.length,
        events,
        message: "Growth events broadcasted successfully"
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error broadcasting growth events:", error);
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
