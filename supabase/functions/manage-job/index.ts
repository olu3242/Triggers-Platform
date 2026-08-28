import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface JobActionRequest {
  job_key: string;
  action: 'pause' | 'resume' | 'run';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (userError || !userData || userData.role !== 'admin') {
      throw new Error('Admin access required');
    }

    const { job_key, action }: JobActionRequest = await req.json();

    if (!job_key || !action) {
      throw new Error('Missing job_key or action');
    }

    const { data: job, error: jobError } = await supabase
      .from('scheduled_jobs')
      .select('*')
      .eq('job_key', job_key)
      .maybeSingle();

    if (jobError || !job) {
      throw new Error('Job not found');
    }

    let result;

    switch (action) {
      case 'pause': {
        const { error: updateError } = await supabase
          .from('scheduled_jobs')
          .update({
            status: 'paused',
            updated_at: new Date().toISOString()
          })
          .eq('job_key', job_key);

        if (updateError) throw updateError;

        result = { success: true, message: 'Job paused successfully' };
        break;
      }

      case 'resume': {
        const { error: updateError } = await supabase
          .from('scheduled_jobs')
          .update({
            status: 'active',
            updated_at: new Date().toISOString()
          })
          .eq('job_key', job_key);

        if (updateError) throw updateError;

        result = { success: true, message: 'Job resumed successfully' };
        break;
      }

      case 'run': {
        const runId = crypto.randomUUID();
        const startTime = Date.now();

        await supabase.from('automation_runs').insert({
          id: runId,
          job_key: job_key,
          category: job.edge_function_name?.replace('run-', '').replace(/-/g, '_') || 'general',
          status: 'running',
          started_at: new Date().toISOString(),
          records_affected: 0
        });

        try {
          const functionUrl = `${supabaseUrl}/functions/v1/${job.edge_function_name}`;
          const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${supabaseKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({})
          });

          const functionResult = await response.json();
          const duration = Date.now() - startTime;

          if (!response.ok) {
            throw new Error(functionResult.error || 'Job execution failed');
          }

          await supabase.from('automation_runs').update({
            status: 'success',
            completed_at: new Date().toISOString(),
            duration_ms: duration,
            records_affected: functionResult.records_affected || 0,
            result_message: functionResult.message || 'Job completed successfully'
          }).eq('id', runId);

          await supabase.from('scheduled_jobs').update({
            last_run_at: new Date().toISOString(),
            last_result: 'success',
            updated_at: new Date().toISOString()
          }).eq('job_key', job_key);

          result = {
            success: true,
            message: 'Job executed successfully',
            records_affected: functionResult.records_affected || 0
          };
        } catch (error) {
          const duration = Date.now() - startTime;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';

          await supabase.from('automation_runs').update({
            status: 'failed',
            completed_at: new Date().toISOString(),
            duration_ms: duration,
            result_message: errorMessage,
            error_details: { error: errorMessage }
          }).eq('id', runId);

          await supabase.from('scheduled_jobs').update({
            last_run_at: new Date().toISOString(),
            last_result: 'failed',
            updated_at: new Date().toISOString()
          }).eq('job_key', job_key);

          throw error;
        }
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Job management error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Job management failed',
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
