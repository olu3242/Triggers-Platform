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

    const { data: sectors, error: sectorsError } = await supabase
      .from("innovation_sectors")
      .select("id, name");

    if (sectorsError) throw sectorsError;

    const weights = {
      conviction: 0.40,
      credits: 0.25,
      triggers: 0.25,
      builders: 0.10
    };

    const updates = [];

    for (const sector of sectors || []) {
      const { data: ideas } = await supabase
        .from("ideas")
        .select("id, conviction_score, is_double_triggered")
        .eq("sector_id", sector.id);

      const totalConviction = ideas?.reduce((sum, idea) => sum + (idea.conviction_score || 0), 0) || 0;
      const doubleTriggersCount = ideas?.filter(idea => idea.is_double_triggered).length || 0;

      const { data: credits } = await supabase
        .from("idea_votes")
        .select("quadratic_cost")
        .in("idea_id", ideas?.map(i => i.id) || []);

      const totalCredits = credits?.reduce((sum, v) => sum + (v.quadratic_cost || 0), 0) || 0;

      const { data: squads } = await supabase
        .from("squad_members")
        .select("squad_id")
        .in("squad_id", ideas?.map(i => `squad_${i.id}`) || []);

      const builderInterest = squads?.length || 0;

      const indexScore =
        (totalConviction * weights.conviction) +
        (totalCredits * weights.credits) +
        (doubleTriggersCount * 100 * weights.triggers) +
        (builderInterest * 10 * weights.builders);

      await supabase
        .from("sector_metrics")
        .upsert({
          sector_id: sector.id,
          total_conviction: totalConviction,
          credits_spent: totalCredits,
          double_triggers: doubleTriggersCount,
          builder_interest: builderInterest,
          updated_at: new Date().toISOString()
        }, {
          onConflict: "sector_id"
        });

      await supabase
        .from("sector_index")
        .upsert({
          sector_id: sector.id,
          index_score: indexScore,
          last_updated: new Date().toISOString()
        }, {
          onConflict: "sector_id"
        });

      updates.push({
        sector: sector.name,
        index_score: indexScore,
        metrics: {
          conviction: totalConviction,
          credits: totalCredits,
          triggers: doubleTriggersCount,
          builders: builderInterest
        }
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        updated: updates.length,
        sectors: updates,
        message: "Sector index updated successfully"
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error updating sector index:", error);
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
