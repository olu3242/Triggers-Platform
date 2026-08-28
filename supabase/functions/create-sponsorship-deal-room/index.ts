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

    const { commitment_id } = await req.json();

    if (!commitment_id) {
      return new Response(
        JSON.stringify({ ok: false, error: "commitment_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: commitment } = await supabase
      .from("sponsorship_commitments")
      .select(`
        *,
        sponsorship_programs(*, sponsors(*)),
        innovation_triggers(title, description, stage)
      `)
      .eq("id", commitment_id)
      .single();

    const { data: terms } = await supabase
      .from("sponsorship_terms")
      .select("*")
      .eq("commitment_id", commitment_id)
      .maybeSingle();

    const { data: participation } = await supabase
      .from("sponsorship_participation")
      .select("*")
      .eq("commitment_id", commitment_id)
      .maybeSingle();

    const { data: warranties } = await supabase
      .from("sponsorship_warranties")
      .select("*")
      .eq("commitment_id", commitment_id);

    const { data: conditions } = await supabase
      .from("sponsorship_conditions")
      .select("*")
      .eq("commitment_id", commitment_id);

    const { data: milestones } = await supabase
      .from("sponsorship_milestones")
      .select("*")
      .eq("commitment_id", commitment_id)
      .order("due_date");

    const { data: approval } = await supabase
      .from("sponsorship_approvals")
      .select("*")
      .eq("commitment_id", commitment_id)
      .maybeSingle();

    const summary = {
      commitment,
      terms,
      participation,
      warranties,
      conditions,
      milestones,
      approval,
      generated_at: new Date().toISOString(),
    };

    const { data: dealRoom } = await supabase
      .from("sponsorship_deal_rooms")
      .insert([{
        commitment_id,
        room_status: "open",
        summary,
        created_by: user.id,
      }])
      .select()
      .single();

    return new Response(
      JSON.stringify({ ok: true, deal_room: dealRoom, summary }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
