import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ExtractRequest {
  trigger_id: string;
  trigger_title: string;
  trigger_description: string;
}

interface KnowledgeData {
  problem: string;
  solution: string;
  execution_steps: string;
  lessons_learned: string;
  impact_summary: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { trigger_id, trigger_title, trigger_description }: ExtractRequest = await req.json();

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      throw new Error("OpenAI API key not configured");
    }

    const prompt = `You are an innovation knowledge extraction AI for the TRIGGERS platform.

Analyze this completed innovation project and extract structured knowledge that will help future builders.

Return ONLY valid JSON in this exact format:
{
  "problem": "<clear problem statement>",
  "solution": "<solution approach>",
  "execution_steps": "<key execution steps>",
  "lessons_learned": "<important lessons>",
  "impact_summary": "<measurable impact achieved>"
}

Project Details:
Title: ${trigger_title}
Description: ${trigger_description}

Focus on actionable insights that can be reused by other innovators.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{
          role: "user",
          content: prompt
        }],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const knowledge: KnowledgeData = JSON.parse(content);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase configuration missing");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: knowledgeEntry, error: insertError } = await supabase
      .from("knowledge_entries")
      .insert([
        {
          trigger_id,
          title: trigger_title,
          problem: knowledge.problem,
          solution: knowledge.solution,
          execution_steps: knowledge.execution_steps,
          lessons_learned: knowledge.lessons_learned,
          impact_summary: knowledge.impact_summary,
        },
      ])
      .select()
      .single();

    if (insertError) {
      throw new Error(`Failed to save knowledge: ${insertError.message}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        knowledge: knowledgeEntry,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error extracting knowledge:", error);

    return new Response(
      JSON.stringify({
        error: error.message || "Failed to extract knowledge",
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
