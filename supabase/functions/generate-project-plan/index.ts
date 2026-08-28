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

    const { project_id, idea_title, idea_description } = await req.json();

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) throw new Error('Unauthorized');

    const projectPlan = {
      phases: [
        {
          phase: "Planning & Design",
          duration: "Week 1-2",
          tasks: [
            "Define MVP scope and core features",
            "Create wireframes and user flows",
            "Design system architecture",
            "Set up development environment"
          ]
        },
        {
          phase: "Backend Development",
          duration: "Week 3-4",
          tasks: [
            "Set up database schema",
            "Build API endpoints",
            "Implement authentication",
            "Create data models and relationships"
          ]
        },
        {
          phase: "Frontend Development",
          duration: "Week 5-6",
          tasks: [
            "Build core UI components",
            "Implement main user flows",
            "Connect to backend APIs",
            "Add responsive design"
          ]
        },
        {
          phase: "Testing & Launch",
          duration: "Week 7-8",
          tasks: [
            "Write and run tests",
            "Fix bugs and optimize performance",
            "Deploy to production",
            "Launch beta and gather feedback"
          ]
        }
      ],
      milestones: [
        {
          name: "Design Complete",
          week: 2,
          deliverables: ["Wireframes", "System architecture", "Design system"]
        },
        {
          name: "Backend Ready",
          week: 4,
          deliverables: ["API endpoints", "Database", "Authentication"]
        },
        {
          name: "MVP Complete",
          week: 6,
          deliverables: ["Working prototype", "Core features", "User interface"]
        },
        {
          name: "Public Launch",
          week: 8,
          deliverables: ["Production deployment", "Documentation", "Landing page"]
        }
      ],
      recommended_tech_stack: {
        frontend: ["React", "TypeScript", "Tailwind CSS"],
        backend: ["Supabase", "PostgreSQL", "Edge Functions"],
        deployment: ["Vercel"],
        tools: ["GitHub", "Figma"]
      },
      team_roles: [
        {
          role: "Full-Stack Engineer",
          responsibilities: ["Backend APIs", "Frontend development", "Database design"],
          time_commitment: "Full-time"
        },
        {
          role: "Product Designer",
          responsibilities: ["UI/UX design", "User research", "Prototyping"],
          time_commitment: "Part-time"
        },
        {
          role: "Domain Expert",
          responsibilities: ["Requirements validation", "User feedback", "Testing"],
          time_commitment: "Advisor"
        }
      ]
    };

    const { data: plan, error: insertError } = await supabase
      .from('project_plans')
      .insert({
        project_id,
        phases: projectPlan.phases,
        milestones: projectPlan.milestones,
        estimated_timeline: "8 weeks to MVP",
        recommended_team_size: 3
      })
      .select()
      .single();

    if (insertError) throw insertError;

    await supabase
      .from('project_architecture')
      .insert({
        project_id,
        architecture_type: "full-stack-web",
        tech_stack: projectPlan.recommended_tech_stack,
        system_components: {
          frontend: "React SPA with Tailwind CSS",
          backend: "Supabase PostgreSQL + Edge Functions",
          authentication: "Supabase Auth",
          storage: "Supabase Storage",
          deployment: "Vercel serverless"
        },
        data_flow: {
          client: "React app",
          api: "Supabase client SDK",
          database: "PostgreSQL with RLS",
          realtime: "Supabase Realtime subscriptions"
        },
        deployment_strategy: "Continuous deployment via Vercel with GitHub integration"
      });

    for (const phase of projectPlan.phases) {
      for (const task of phase.tasks) {
        await supabase
          .from('project_tasks')
          .insert({
            project_id,
            task_title: task,
            task_description: `${phase.phase} - ${task}`,
            status: 'pending',
            priority: phase.phase.includes('Planning') ? 'high' : 'medium'
          });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        plan: {
          ...plan,
          tech_stack: projectPlan.recommended_tech_stack,
          team_roles: projectPlan.team_roles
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
    console.error("Error generating project plan:", error);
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
