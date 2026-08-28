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

    const { project_id, provider_key = "vscode_web" } = await req.json();

    if (!project_id) {
      return new Response(
        JSON.stringify({ ok: false, error: "project_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: project } = await supabase
      .from("connected_projects")
      .select("*")
      .eq("id", project_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!project) {
      return new Response(
        JSON.stringify({ ok: false, error: "Project not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let workspace_url = "";

    if (provider_key === "vscode_web") {
      workspace_url = `https://vscode.dev/github/${project.repo_owner}/${project.repo_name}/tree/${project.default_branch}`;
    } else if (provider_key === "github_codespaces") {
      workspace_url = `https://github.com/${project.repo_owner}/${project.repo_name}/codespaces`;
    }

    const { data: session } = await supabase
      .from("ide_sessions")
      .insert([{
        user_id: user.id,
        project_id: project.id,
        provider_key,
        workspace_url,
        session_status: "launched",
        launched_at: new Date().toISOString(),
      }])
      .select()
      .single();

    await supabase.from("ide_audit_logs").insert([{
      user_id: user.id,
      project_id: project.id,
      action_type: "launch_ide",
      message: `Launched ${provider_key} for ${project.repo_full_name || `${project.repo_owner}/${project.repo_name}`}`,
      metadata: { provider_key, workspace_url },
    }]);

    return new Response(
      JSON.stringify({ ok: true, session, workspace_url }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
