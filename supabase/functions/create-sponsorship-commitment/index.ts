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
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const {
      program_id,
      trigger_id,
      title,
      commitment_type,
      commitment_value,
      currency,
      created_by
    } = await req.json();

    if (!program_id || !title || !commitment_type) {
      return new Response(
        JSON.stringify({ ok: false, error: "program_id, title, and commitment_type are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: commitment, error: commitmentError } = await supabase
      .from("sponsorship_commitments")
      .insert([{
        program_id,
        trigger_id: trigger_id || null,
        title,
        commitment_type,
        commitment_value: commitment_value || 0,
        currency: currency || "USD",
        status: "pending",
      }])
      .select()
      .single();

    if (commitmentError) throw commitmentError;

    await supabase.from("sponsorship_terms").insert([{
      commitment_id: commitment.id,
      term_version: "v1",
      exclusivity_scope: "non_exclusive",
      term_length_months: 6,
      ip_ownership_model: "founder_retains_pre_existing",
    }]);

    await supabase.from("sponsorship_participation").insert([{
      commitment_id: commitment.id,
      triggers_fee_type: "hybrid",
      activation_fee: 0,
      success_fee_percent: 10,
      equity_percent: 0,
      revenue_share_percent: 0,
      revenue_share_cap_multiple: 0,
      notes: "Default TRIGGERS participation template: 10% success fee, optional 3-5% equity or 7% revenue share until 2x cap",
    }]);

    const defaultWarranties = [
      {
        commitment_id: commitment.id,
        warranty_type: "platform_services",
        warranty_text: "TRIGGERS will provide commercially reasonable efforts in workflow orchestration, routing, validation, and platform operations.",
      },
      {
        commitment_id: commitment.id,
        warranty_type: "no_outcome_guarantee",
        warranty_text: "TRIGGERS does not guarantee funding, commercialization, market adoption, profitability, or any specific outcome.",
      },
      {
        commitment_id: commitment.id,
        warranty_type: "founder_materials",
        warranty_text: "Project owners warrant that submitted materials are owned or properly licensed and do not knowingly infringe third-party rights.",
      },
      {
        commitment_id: commitment.id,
        warranty_type: "sponsor_authority",
        warranty_text: "Sponsor warrants it has authority to provide the committed support and that such support is lawfully sourced.",
      },
    ];

    await supabase.from("sponsorship_warranties").insert(defaultWarranties);

    const defaultConditions = [
      {
        commitment_id: commitment.id,
        condition_type: "lawful_use",
        condition_text: "Funds and platform support must be used solely for lawful, peaceful, ethical, and socially responsible purposes.",
      },
      {
        commitment_id: commitment.id,
        condition_type: "anti_violence",
        condition_text: "No sponsorship support may be used for violence, terrorism, civil unrest incitement, unlawful overthrow, or extremist activity.",
      },
      {
        commitment_id: commitment.id,
        condition_type: "anti_corruption",
        condition_text: "All parties must comply with anti-corruption, anti-bribery, sanctions, and anti-money-laundering obligations.",
      },
      {
        commitment_id: commitment.id,
        condition_type: "ethical_ai",
        condition_text: "Where AI is used, it must comply with TRIGGERS responsible innovation and AI safety policies, including human review where appropriate.",
      },
      {
        commitment_id: commitment.id,
        condition_type: "reputational_safety",
        condition_text: "TRIGGERS may suspend or terminate support where platform integrity, public trust, or legal compliance is at risk.",
      },
    ];

    await supabase.from("sponsorship_conditions").insert(defaultConditions);

    await supabase.from("sponsorship_approvals").insert([{
      commitment_id: commitment.id,
      approval_status: "pending",
    }]);

    await supabase.from("automation_runs").insert([{
      job_key: "create-sponsorship-commitment",
      category: "sponsorship",
      status: "success",
      records_affected: 1,
      result_message: `Created sponsorship commitment: ${title}`,
      completed_at: new Date().toISOString(),
      triggered_by: created_by || null,
    }]);

    return new Response(
      JSON.stringify({ ok: true, commitment }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
