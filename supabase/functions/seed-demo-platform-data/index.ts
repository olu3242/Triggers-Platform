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
      ideas_seeded: 0,
      triggers_seeded: 0,
      partners_seeded: 0,
      contacts_seeded: 0,
    };

    const demoIdeas = [
      {
        title: "Community Clean Water Trigger",
        description: "A localized platform-driven initiative to identify, fund, and execute clean water solutions in underserved communities.",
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
    ];

    for (const idea of demoIdeas) {
      const { data: existing } = await supabase
        .from("ideas")
        .select("id")
        .eq("title", idea.title)
        .maybeSingle();

      if (!existing) {
        await supabase.from("ideas").insert([idea]);
        summary.ideas_seeded++;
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
    ];

    for (const partner of demoPartners) {
      const { data: existing } = await supabase
        .from("partner_profiles")
        .select("id")
        .eq("name", partner.name)
        .maybeSingle();

      if (!existing) {
        const { data: inserted } = await supabase
          .from("partner_profiles")
          .insert([partner])
          .select()
          .single();

        summary.partners_seeded++;

        if (inserted) {
          await supabase.from("partner_contacts").insert([{
            partner_id: inserted.id,
            contact_name: `Contact for ${partner.name}`,
            contact_email: `contact@${partner.name.toLowerCase().replace(/\s+/g, '')}.demo`,
            contact_role: "Primary Contact",
            is_primary: true,
          }]);
          summary.contacts_seeded++;
        }
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: "Demo platform data seeded successfully",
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
