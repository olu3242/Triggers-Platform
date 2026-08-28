import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ScoreRequest {
  title: string;
  description: string;
  category?: string;
}

interface ScoreResponse {
  impact_score: number;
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
    const { title, description, category }: ScoreRequest = await req.json();

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      throw new Error("OpenAI API key not configured");
    }

    const prompt = `You are an AI innovation evaluator for the TRIGGERS civic innovation platform.

Evaluate this innovation idea and provide:
1. An impact score from 0-100 based on:
   - Societal impact potential (40%)
   - Feasibility and practicality (30%)
   - Scalability (20%)
   - Innovation level (10%)

2. A concise 2-3 sentence summary explaining the score

Idea Details:
Title: ${title}
Category: ${category || "General"}
Description: ${description}

Return ONLY valid JSON in this exact format:
{
  "impact_score": <number 0-100>,
  "impact_summary": "<brief explanation>"
}`;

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
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    const result: ScoreResponse = JSON.parse(content);

    return new Response(
      JSON.stringify(result),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error scoring idea:", error);

    return new Response(
      JSON.stringify({
        error: error.message || "Failed to score idea",
        impact_score: 50,
        impact_summary: "Unable to generate AI score at this time. Default score applied."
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
