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

    const { project_id, justification } = await req.json();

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

    const { data: policy } = await supabase
      .from("project_access_policies")
      .select("*")
      .eq("project_id", project.id)
      .maybeSingle();

    if (!policy?.requires_approval_for_write) {
      const { data: updated } = await supabase
        .from("connected_projects")
        .update({ write_enabled: true, access_mode: "contributor" })
        .eq("id", project.id)
        .select()
        .single();

      await supabase.from("ide_audit_logs").insert([{
        user_id: user.id,
        project_id: project.id,
        action_type: "enable_write_access",
        message: `Write access enabled for ${project.repo_full_name || `${project.repo_owner}/${project.repo_name}`}`,
        metadata: { justification, auto_approved: true },
      }]);

      return new Response(
        JSON.stringify({ ok: true, project: updated, auto_approved: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: approval } = await supabase
      .from("approval_requests")
      .insert([{
        request_type: "write_access",
        entity_type: "connected_project",
        entity_id: project.id,
        requested_by: user.id,
        status: "pending",
        validation_status: "pending",
        payload: {
          project_id,
          project_name: project.repo_full_name || `${project.repo_owner}/${project.repo_name}`,
          justification,
        },
      }])
      .select()
      .single();

    await supabase.from("ide_audit_logs").insert([{
      user_id: user.id,
      project_id: project.id,
      action_type: "request_write_access",
      message: `Write access requested for ${project.repo_full_name || `${project.repo_owner}/${project.repo_name}`}`,
      metadata: { justification, approval_id: approval.id },
    }]);

    return new Response(
      JSON.stringify({ ok: true, approval, requires_approval: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
