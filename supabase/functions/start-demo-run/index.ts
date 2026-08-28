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
    const { scenario_key, run_type = "practice", started_by } = await req.json();

    if (!scenario_key) {
      return new Response(
        JSON.stringify({ ok: false, error: "scenario_key is required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: scenario } = await supabase
      .from("demo_scenarios")
      .select("*")
      .eq("scenario_key", scenario_key)
      .eq("is_active", true)
      .maybeSingle();

    if (!scenario) {
      return new Response(
        JSON.stringify({ ok: false, error: "Demo scenario not found or inactive" }),
        {
          status: 404,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const { data: steps } = await supabase
      .from("demo_scenario_steps")
      .select("*")
      .eq("scenario_id", scenario.id)
      .order("step_number", { ascending: true });

    const { data: demoRun } = await supabase
      .from("demo_runs")
      .insert([{
        scenario_id: scenario.id,
        run_type,
        status: "in_progress",
        started_by: started_by || null,
        started_at: new Date().toISOString(),
      }])
      .select()
      .single();

    const runSteps = (steps || []).map((step: any) => ({
      demo_run_id: demoRun?.id,
      step_id: step.id,
      step_number: step.step_number,
      status: "pending",
    }));

    if (runSteps.length > 0) {
      await supabase.from("demo_run_steps").insert(runSteps);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        demo_run: demoRun,
        scenario,
        steps: steps || [],
        total_steps: steps?.length || 0,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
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
