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

    const { repo_owner, repo_name, repo_full_name, default_branch, visibility } = await req.json();

    if (!repo_owner || !repo_name) {
      return new Response(
        JSON.stringify({ ok: false, error: "repo_owner and repo_name are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: existing } = await supabase
      .from("connected_projects")
      .select("*")
      .eq("user_id", user.id)
      .eq("repo_owner", repo_owner)
      .eq("repo_name", repo_name)
      .maybeSingle();

    let project;

    if (existing) {
      const { data: updated } = await supabase
        .from("connected_projects")
        .update({
          repo_full_name,
          default_branch,
          visibility,
        })
        .eq("id", existing.id)
        .select()
        .single();

      project = updated;
    } else {
      const { data: inserted } = await supabase
        .from("connected_projects")
        .insert([{
          user_id: user.id,
          provider_key: "github",
          repo_owner,
          repo_name,
          repo_full_name,
          default_branch: default_branch || "main",
          access_mode: "read_only",
          visibility,
          write_enabled: false,
        }])
        .select()
        .single();

      project = inserted;

      await supabase
        .from("project_access_policies")
        .insert([{
          project_id: project.id,
          portfolio_protection_mode: "protected",
          requires_approval_for_write: true,
          allow_branch_restrictions: true,
          allow_export: false,
          allow_download: false,
        }]);
    }

    await supabase.from("ide_audit_logs").insert([{
      user_id: user.id,
      project_id: project.id,
      action_type: "save_project",
      message: `Saved project: ${repo_full_name || `${repo_owner}/${repo_name}`}`,
      metadata: { repo_owner, repo_name, visibility },
    }]);

    return new Response(
      JSON.stringify({ ok: true, project }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
