import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { authenticateRequest, FunctionAuthError, requireAdmin } from "../_shared/auth.ts";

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
    const identity = await authenticateRequest(req, true);
    if (!identity.internal) await requireAdmin(identity.service, identity.user);
    const supabase = identity.service;

    const { data: ideas, error: ideasError } = await supabase
      .from("ideas")
      .select("id, conviction_score");

    if (ideasError) throw ideasError;

    const decayFactor = 0.1;
    const updates = [];

    for (const idea of ideas || []) {
      const { data: votes, error: votesError } = await supabase
        .from("idea_votes")
        .select("final_influence")
        .eq("idea_id", idea.id)
        .gte("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString());

      if (votesError) continue;

      const recentInfluence = votes?.reduce((sum, v) => sum + (v.final_influence || 0), 0) || 0;
      const currentConviction = idea.conviction_score || 0;
      const newConviction = currentConviction * (1 - decayFactor) + recentInfluence;

      updates.push({
        id: idea.id,
        conviction_score: newConviction
      });

      await supabase
        .from("idea_conviction")
        .upsert({
          idea_id: idea.id,
          conviction_score: newConviction,
          trend: newConviction > currentConviction ? "rising" :
                 newConviction < currentConviction ? "falling" : "stable"
        }, {
          onConflict: "idea_id"
        });
    }

    for (const update of updates) {
      await supabase
        .from("ideas")
        .update({ conviction_score: update.conviction_score })
        .eq("id", update.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        updated: updates.length,
        message: "Conviction scores updated successfully"
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error updating conviction scores:", error);
    const status = error instanceof FunctionAuthError ? error.status : 500;
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
