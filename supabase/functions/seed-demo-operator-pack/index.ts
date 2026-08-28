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

    const summary = {
      scenarios_verified: 0,
      steps_verified: 0,
      accounts_created: 0,
      demo_data_seeded: 0,
    };

    const { data: scenarios } = await supabase
      .from("demo_scenarios")
      .select("id, scenario_key");

    summary.scenarios_verified = scenarios?.length || 0;

    const { data: steps } = await supabase
      .from("demo_scenario_steps")
      .select("id");

    summary.steps_verified = steps?.length || 0;

    const demoIdeas = [
      {
        title: "Community Clean Water Trigger",
        description: "A localized platform-driven initiative to identify, fund, and execute clean water solutions in underserved communities across Nigeria.",
        category: "infrastructure",
        geography_type: "country",
        country: "nigeria",
        validation_status: "passed",
        approval_status: "approved",
      },
      {
        title: "AI Teacher Support Network",
        description: "A cross-regional support trigger for teachers needing AI-backed instructional tools and collaboration squads.",
        category: "education",
        geography_type: "region",
        region: "africa",
        validation_status: "passed",
        approval_status: "approved",
      },
      {
        title: "Youth Skills Mobilization Hub",
        description: "Platform-driven skills training and job placement initiative for young adults in urban centers.",
        category: "education",
        geography_type: "city",
        country: "nigeria",
        city: "Lagos",
        validation_status: "in_review",
        approval_status: "pending",
      },
    ];

    for (const idea of demoIdeas) {
      const { data: existing } = await supabase
        .from("ideas")
        .select("id")
        .eq("title", idea.title)
        .maybeSingle();

      if (!existing) {
        await supabase.from("ideas").insert([idea]);
        summary.demo_data_seeded++;
      }
    }

    const demoTriggers = [
      {
        title: "Community Clean Water Trigger",
        description: "Active clean water initiative in pilot stage with growing squad.",
        category: "infrastructure",
        stage: "pilot",
        geography_type: "country",
        country: "nigeria",
        momentum_score: 75,
        stage_transition_status: "approved",
      },
      {
        title: "AI Teacher Support Network",
        description: "Education trigger in validation with partner interest.",
        category: "education",
        stage: "validation",
        geography_type: "region",
        region: "africa",
        momentum_score: 60,
      },
    ];

    for (const trigger of demoTriggers) {
      const { data: existing } = await supabase
        .from("triggers")
        .select("id")
        .eq("title", trigger.title)
        .maybeSingle();

      if (!existing) {
        await supabase.from("triggers").insert([trigger]);
        summary.demo_data_seeded++;
      }
    }

    const demoPartners = [
      {
        name: "Global Education Fund",
        partner_type: "grant_program",
        focus_areas: ["education", "ai", "community"],
        regions: ["africa"],
        countries: ["nigeria"],
        active: true,
        onboarding_status: "completed",
        approval_status: "approved",
        validation_status: "passed",
      },
      {
        name: "Civic Impact Alliance",
        partner_type: "strategic_partner",
        focus_areas: ["government", "community", "infrastructure"],
        regions: ["africa"],
        countries: ["nigeria"],
        active: true,
        onboarding_status: "completed",
        approval_status: "approved",
        validation_status: "passed",
      },
      {
        name: "Future Cities Foundation",
        partner_type: "impact_investor",
        focus_areas: ["infrastructure", "sustainability", "technology"],
        regions: ["africa", "asia"],
        countries: ["nigeria", "kenya"],
        active: true,
        onboarding_status: "completed",
        approval_status: "approved",
        validation_status: "passed",
      },
    ];

    for (const partner of demoPartners) {
      const { data: existing } = await supabase
        .from("partner_profiles")
        .select("id")
        .eq("name", partner.name)
        .maybeSingle();

      if (!existing) {
        await supabase.from("partner_profiles").insert([partner]);
        summary.demo_data_seeded++;
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: "Demo operator pack seeded successfully",
        summary,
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
