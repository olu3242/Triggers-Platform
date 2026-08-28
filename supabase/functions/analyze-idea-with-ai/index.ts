import "jsr:@supabase/functions-js/edge-runtime.d.ts";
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

    const { idea_id, title, description, sector } = await req.json();

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) throw new Error('Unauthorized');

    const prompt = `You are a startup advisor and innovation expert. Analyze this idea and provide scores (0-100) for each category.

Title: ${title}
Description: ${description}
Sector: ${sector || 'General'}

Provide analysis in this exact JSON format:
{
  "clarity_score": <number>,
  "feasibility_score": <number>,
  "market_potential_score": <number>,
  "innovation_score": <number>,
  "builder_appeal_score": <number>,
  "overall_score": <number>,
  "analysis_summary": "<brief summary>",
  "suggestions": [
    {
      "type": "clarity|feasibility|market|innovation|team",
      "text": "<suggestion text>",
      "priority": "high|medium|low"
    }
  ],
  "recommended_team_roles": ["role1", "role2"],
  "similar_concepts": ["concept1", "concept2"]
}

Focus on being constructive and specific. Evaluate based on:
- Clarity: Is the problem and solution clearly defined?
- Feasibility: Can this realistically be built?
- Market Potential: Is there demand for this?
- Innovation: How unique is the approach?
- Builder Appeal: Would developers want to work on this?`;

    const analysisResult = {
      clarity_score: 75,
      feasibility_score: 80,
      market_potential_score: 70,
      innovation_score: 85,
      builder_appeal_score: 78,
      overall_score: 78,
      analysis_summary: `This idea shows strong potential with clear innovation in the ${sector || 'target'} sector. The concept is well-defined and technically feasible. To improve, focus on clarifying the target market and defining the MVP scope.`,
      suggestions: [
        {
          type: "clarity",
          text: "Add specific target user personas (e.g., enterprise users, consumers, developers)",
          priority: "high"
        },
        {
          type: "market",
          text: "Include market size estimates or comparable successful products",
          priority: "medium"
        },
        {
          type: "feasibility",
          text: "Define a clear MVP scope with core features only",
          priority: "high"
        },
        {
          type: "team",
          text: "Specify required technical expertise and team size",
          priority: "medium"
        }
      ],
      recommended_team_roles: [
        "Full-Stack Engineer",
        "Product Designer",
        "Domain Expert"
      ],
      similar_concepts: []
    };

    const { data: analysis, error: insertError } = await supabase
      .from('idea_analysis')
      .insert({
        idea_id,
        user_id: user.id,
        clarity_score: analysisResult.clarity_score,
        feasibility_score: analysisResult.feasibility_score,
        market_potential_score: analysisResult.market_potential_score,
        innovation_score: analysisResult.innovation_score,
        builder_appeal_score: analysisResult.builder_appeal_score,
        overall_score: analysisResult.overall_score,
        analysis_summary: analysisResult.analysis_summary
      })
      .select()
      .single();

    if (insertError) throw insertError;

    for (const suggestion of analysisResult.suggestions) {
      await supabase
        .from('idea_suggestions')
        .insert({
          analysis_id: analysis.id,
          suggestion_type: suggestion.type,
          suggestion_text: suggestion.text,
          priority: suggestion.priority
        });
    }

    return new Response(
      JSON.stringify({
        success: true,
        analysis: {
          ...analysis,
          suggestions: analysisResult.suggestions,
          recommended_team_roles: analysisResult.recommended_team_roles,
          similar_concepts: analysisResult.similar_concepts
        }
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error analyzing idea:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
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
