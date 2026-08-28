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

    const {
      commitment_id,
      template_key,
      activation_fee,
      success_fee_percent,
      equity_percent,
      revenue_share_percent,
      revenue_share_cap_multiple,
      term_length_months,
      exclusivity_scope
    } = await req.json();

    if (!commitment_id || !template_key) {
      return new Response(
        JSON.stringify({ ok: false, error: "commitment_id and template_key are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const [{ data: commitment }, { data: template }] = await Promise.all([
      supabase
        .from("sponsorship_commitments")
        .select("*, sponsorship_programs(*, sponsors(*))")
        .eq("id", commitment_id)
        .single(),
      supabase
        .from("sponsorship_term_templates")
        .select("*")
        .eq("template_key", template_key)
        .single(),
    ]);

    if (!commitment) {
      return new Response(
        JSON.stringify({ ok: false, error: "Commitment not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!template) {
      return new Response(
        JSON.stringify({ ok: false, error: "Template not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resolvedActivationFee = Number(activation_fee ?? 0);
    const resolvedSuccessFee = Number(success_fee_percent ?? template.default_success_fee_percent ?? 10);
    const resolvedEquity = Number(equity_percent ?? template.default_equity_percent ?? 0);
    const resolvedRevenueShare = Number(revenue_share_percent ?? template.default_revenue_share_percent ?? 0);
    const resolvedRevenueCap = Number(revenue_share_cap_multiple ?? template.default_revenue_share_cap_multiple ?? 0);
    const resolvedTermMonths = Number(term_length_months ?? template.default_term_length_months ?? 6);
    const resolvedExclusivity = exclusivity_scope || template.exclusivity_default || "non-exclusive";

    const summary = {
      sponsor_class: template.sponsor_class,
      sponsor_name: commitment.sponsorship_programs?.sponsors?.sponsor_name,
      program_name: commitment.sponsorship_programs?.program_name,
      commitment_title: commitment.title,
      commitment_type: commitment.commitment_type,
      commitment_value: commitment.commitment_value || 0,
      currency: commitment.currency || "USD",
      activation_fee: resolvedActivationFee,
      success_fee_percent: resolvedSuccessFee,
      equity_percent: resolvedEquity,
      revenue_share_percent: resolvedRevenueShare,
      revenue_share_cap_multiple: resolvedRevenueCap,
      term_length_months: resolvedTermMonths,
      exclusivity_scope: resolvedExclusivity,
      generated_at: new Date().toISOString(),
    };

    const { data: sheet, error } = await supabase
      .from("sponsorship_term_sheets")
      .insert([{
        commitment_id,
        template_id: template.id,
        sheet_title: `${commitment.title} - Term Sheet`,
        sponsor_class: template.sponsor_class,
        term_length_months: resolvedTermMonths,
        activation_fee: resolvedActivationFee,
        success_fee_percent: resolvedSuccessFee,
        equity_percent: resolvedEquity,
        revenue_share_percent: resolvedRevenueShare,
        revenue_share_cap_multiple: resolvedRevenueCap,
        exclusivity_scope: resolvedExclusivity,
        lawful_use_clause: template.lawful_use_text,
        ip_ownership_clause: template.ip_ownership_text,
        commercialization_clause: template.commercialization_text,
        termination_clause: template.termination_text,
        summary,
        status: "draft",
        created_by: user.id,
      }])
      .select()
      .single();

    if (error) throw error;

    const sections = [
      {
        term_sheet_id: sheet.id,
        section_key: "deal_overview",
        section_title: "Deal Overview",
        section_content: `This term sheet outlines the proposed sponsorship framework for ${commitment.title} under the ${commitment.sponsorship_programs?.program_name || 'sponsorship program'}.`,
        sort_order: 1,
      },
      {
        term_sheet_id: sheet.id,
        section_key: "sponsorship_commitment",
        section_title: "Sponsorship Commitment",
        section_content: `Commitment Type: ${commitment.commitment_type}. Commitment Value: ${commitment.commitment_value || 0} ${commitment.currency || "USD"}. Sponsor: ${commitment.sponsorship_programs?.sponsors?.sponsor_name || 'N/A'}.`,
        sort_order: 2,
      },
      {
        term_sheet_id: sheet.id,
        section_key: "triggers_participation",
        section_title: "TRIGGERS Participation",
        section_content: `Activation Fee: $${resolvedActivationFee.toLocaleString()}. Success Fee: ${resolvedSuccessFee}%. Equity: ${resolvedEquity}%. Revenue Share: ${resolvedRevenueShare}%${resolvedRevenueCap > 0 ? ` until ${resolvedRevenueCap}x cap` : ''}.`,
        sort_order: 3,
      },
      {
        term_sheet_id: sheet.id,
        section_key: "conditions_use",
        section_title: "Conditions of Use",
        section_content: template.lawful_use_text,
        sort_order: 4,
      },
      {
        term_sheet_id: sheet.id,
        section_key: "ip_commercialization",
        section_title: "IP and Commercialization",
        section_content: `${template.ip_ownership_text}\n\n${template.commercialization_text}`,
        sort_order: 5,
      },
      {
        term_sheet_id: sheet.id,
        section_key: "termination",
        section_title: "Term / Renewal / Termination",
        section_content: `Term Length: ${resolvedTermMonths} months. Exclusivity: ${resolvedExclusivity}. ${template.termination_text}`,
        sort_order: 6,
      },
    ];

    await supabase.from("sponsorship_term_sheet_sections").insert(sections);

    await supabase.from("sponsorship_term_sheet_approvals").insert([{
      term_sheet_id: sheet.id,
      approval_status: "pending",
    }]);

    await supabase.from("automation_runs").insert([{
      job_key: "generate-sponsorship-term-sheet",
      category: "sponsorship",
      status: "success",
      records_affected: sections.length,
      result_message: `Generated term sheet for commitment: ${commitment.title}`,
      completed_at: new Date().toISOString(),
      triggered_by: user.id,
    }]);

    return new Response(
      JSON.stringify({ ok: true, term_sheet: sheet }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
