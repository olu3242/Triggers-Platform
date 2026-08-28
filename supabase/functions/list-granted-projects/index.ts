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
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ ok: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: account } = await supabase
      .from("connected_code_accounts")
      .select("*")
      .eq("user_id", user.id)
      .eq("provider_key", "github")
      .maybeSingle();

    if (!account) {
      return new Response(
        JSON.stringify({ ok: false, error: "No GitHub account connected" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mockRepos = [
      {
        id: 1,
        name: "my-portfolio-site",
        owner: account.external_username || "user",
        full_name: `${account.external_username || "user"}/my-portfolio-site`,
        description: "Personal portfolio website",
        private: false,
        default_branch: "main",
      },
      {
        id: 2,
        name: "secret-project",
        owner: account.external_username || "user",
        full_name: `${account.external_username || "user"}/secret-project`,
        description: "Confidential client work",
        private: true,
        default_branch: "main",
      },
      {
        id: 3,
        name: "open-source-lib",
        owner: account.external_username || "user",
        full_name: `${account.external_username || "user"}/open-source-lib`,
        description: "Open source library",
        private: false,
        default_branch: "develop",
      },
    ];

    return new Response(
      JSON.stringify({ ok: true, repos: mockRepos }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
