import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface IdeaRefinementRequest {
  idea_id: string;
}

interface IdeaData {
  id: string;
  title: string;
  description: string;
  category: string;
  impact_score: number | null;
  try_again_count: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { idea_id }: IdeaRefinementRequest = await req.json();

    if (!idea_id) {
      return new Response(
        JSON.stringify({ error: "idea_id is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: idea, error: ideaError } = await supabase
      .from("ideas")
      .select("id, title, description, category, impact_score")
      .eq("id", idea_id)
      .maybeSingle();

    if (ideaError || !idea) {
      return new Response(
        JSON.stringify({ error: "Idea not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { count: tryAgainCount } = await supabase
      .from("trigger_votes")
      .select("*", { count: "exact", head: true })
      .eq("idea_id", idea_id)
      .eq("vote_type", "try_again");

    const ideaData: IdeaData = {
      ...idea,
      try_again_count: tryAgainCount || 0,
    };

    const refinementSuggestions = generateRefinementSuggestions(ideaData);

    const { error: insertError } = await supabase
      .from("knowledge_base")
      .insert({
        title: `Refinement Suggestions for: ${idea.title}`,
        content: refinementSuggestions.fullAnalysis,
        type: "refinement",
        category: idea.category,
        tags: ["refinement", "ai-generated", idea.category],
        metadata: {
          idea_id: idea.id,
          suggestions: refinementSuggestions.keyPoints,
          try_again_count: ideaData.try_again_count,
        },
      });

    if (insertError) {
      console.error("Error saving refinement:", insertError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        refinement: refinementSuggestions,
        idea: ideaData,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error in refine-idea function:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generateRefinementSuggestions(idea: IdeaData): {
  keyPoints: string[];
  fullAnalysis: string;
} {
  const keyPoints: string[] = [];
  const sections: string[] = [];

  sections.push(`# Refinement Suggestions for: ${idea.title}\n`);
  sections.push(`**Category:** ${idea.category}`);
  sections.push(`**Community Feedback:** ${idea.try_again_count} Try Again votes\n`);

  if (!idea.description || idea.description.length < 100) {
    keyPoints.push("Add more detailed description");
    sections.push(`## 1. Strengthen Your Description

Your idea description is brief. Consider expanding it to include:

- **The Problem:** What specific problem does this solve? Who is affected?
- **The Solution:** How does your idea address this problem?
- **The Impact:** What changes when this idea is implemented?
- **First Steps:** What's the most practical first action?

Aim for at least 200-300 words to give the community a clear understanding.`);
  }

  if (idea.description && !idea.description.toLowerCase().includes("problem")) {
    keyPoints.push("Clarify the core problem");
    sections.push(`## 2. Define the Problem Clearly

Strong ideas start with a clear problem statement. Try answering:

- What frustration, gap, or challenge does this address?
- Who experiences this problem most acutely?
- Why hasn't this been solved yet?
- What happens if this problem continues unsolved?`);
  }

  if (idea.description && !idea.description.match(/\d+/)) {
    keyPoints.push("Add concrete metrics or examples");
    sections.push(`## 3. Include Concrete Examples or Data

Add credibility and clarity by including:

- Specific numbers (e.g., "affects 5,000+ residents")
- Real examples (e.g., "similar to what Portland implemented")
- Measurable goals (e.g., "reduce wait times by 30%")
- Timeline estimates (e.g., "could launch pilot in 3 months")`);
  }

  if (!idea.impact_score || idea.impact_score < 50) {
    keyPoints.push("Strengthen feasibility and impact");
    sections.push(`## 4. Boost Feasibility & Impact

To increase community support:

- **Make it actionable:** Break down into concrete first steps
- **Show quick wins:** Identify what can be done immediately
- **Reduce barriers:** Address potential obstacles upfront
- **Demonstrate value:** Explain tangible benefits clearly`);
  }

  const categorySpecificSuggestions = getCategorySpecificSuggestions(idea.category);
  if (categorySpecificSuggestions) {
    keyPoints.push(`Apply ${idea.category}-specific best practices`);
    sections.push(`## 5. Category-Specific Recommendations\n\n${categorySpecificSuggestions}`);
  }

  sections.push(`## Next Steps

1. **Revise your idea** with these suggestions in mind
2. **Re-submit** or update your current submission
3. **Engage with voters** who left Try Again votes to understand their concerns
4. **Build momentum** by addressing community feedback

The community sees promise in your idea - these refinements can help it reach activation threshold!`);

  return {
    keyPoints,
    fullAnalysis: sections.join("\n\n"),
  };
}

function getCategorySpecificSuggestions(category: string): string {
  const suggestions: Record<string, string> = {
    infrastructure: `For infrastructure ideas:
- Include location specifics and current conditions
- Estimate costs (even rough ranges help)
- Identify funding sources or partnerships
- Consider maintenance and long-term sustainability
- Address safety and accessibility requirements`,

    community: `For community ideas:
- Identify target participants and how to reach them
- Suggest specific venues or platforms
- Outline initial activities or programming
- Address inclusivity and accessibility
- Propose leadership or organizational structure`,

    environment: `For environmental ideas:
- Quantify environmental impact (carbon, waste, etc.)
- Identify measurable success metrics
- Address implementation timeline
- Consider scalability and replication potential
- Connect to existing environmental initiatives`,

    technology: `For technology ideas:
- Specify technical requirements and platforms
- Address data privacy and security
- Identify user groups and their needs
- Consider accessibility for all skill levels
- Outline testing and iteration plan`,

    education: `For education ideas:
- Define target learners and their needs
- Specify curriculum or content areas
- Address instructor/facilitator requirements
- Consider equity and access issues
- Propose assessment or success metrics`,

    health: `For health ideas:
- Identify specific health outcomes targeted
- Address privacy and compliance requirements
- Consider vulnerable populations
- Specify partnerships with health providers
- Include evaluation metrics`,
  };

  return suggestions[category.toLowerCase()] || `Consider adding:
- More specific implementation details
- Clear success metrics
- Potential partners or resources
- Timeline with milestones
- How to measure impact`;
}
