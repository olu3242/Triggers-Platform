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

    const { data: activated, error } = await identity.service.rpc("process_double_triggers");
    if (error) throw error;

    return new Response(
      JSON.stringify({
        success: true,
        activated: activated?.length || 0,
        ideas: activated || [],
        message: `${activated?.length || 0} Double Trigger(s) activated`
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error detecting double triggers:", error);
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
