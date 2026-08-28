import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SearchRequest {
  query: string;
  limit?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { query, limit = 10 }: SearchRequest = await req.json();

    if (!query) {
      throw new Error("Search query is required");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase configuration missing");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const searchPattern = `%${query}%`;

    const { data: knowledgeResults, error: knowledgeError } = await supabase
      .from("knowledge_entries")
      .select("*")
      .or(`title.ilike.${searchPattern},problem.ilike.${searchPattern},solution.ilike.${searchPattern},lessons_learned.ilike.${searchPattern}`)
      .limit(limit);

    if (knowledgeError) {
      throw new Error(`Knowledge search failed: ${knowledgeError.message}`);
    }

    const { data: playbookResults, error: playbookError } = await supabase
      .from("playbooks")
      .select("*")
      .or(`title.ilike.${searchPattern},description.ilike.${searchPattern},category.ilike.${searchPattern}`)
      .limit(limit);

    if (playbookError) {
      throw new Error(`Playbook search failed: ${playbookError.message}`);
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    let aiSuggestion = null;

    if (openaiKey && (knowledgeResults.length > 0 || playbookResults.length > 0)) {
      const context = {
        knowledge: knowledgeResults.slice(0, 3).map(k => ({
          title: k.title,
          problem: k.problem,
          solution: k.solution,
        })),
        playbooks: playbookResults.slice(0, 3).map(p => ({
          title: p.title,
          description: p.description,
        })),
      };

      const aiPrompt = `Based on the user's search query: "${query}"

Here are relevant knowledge entries and playbooks from our innovation platform:

${JSON.stringify(context, null, 2)}

Provide a brief, helpful summary (2-3 sentences) of the most relevant insights that would help someone working on this type of innovation.`;

      try {
        const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${openaiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [{
              role: "user",
              content: aiPrompt
            }],
            temperature: 0.7,
            max_tokens: 150,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiSuggestion = aiData.choices[0].message.content;
        }
      } catch (err) {
        console.error("AI suggestion failed:", err);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        results: {
          knowledge: knowledgeResults,
          playbooks: playbookResults,
        },
        total: knowledgeResults.length + playbookResults.length,
        ai_suggestion: aiSuggestion,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error searching knowledge:", error);

    return new Response(
      JSON.stringify({
        error: error.message || "Failed to search knowledge",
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
