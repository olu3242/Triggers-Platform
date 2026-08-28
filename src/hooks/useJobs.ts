import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface ScheduledJob {
  id: string;
  job_key: string;
  title: string;
  description: string;
  frequency: string;
  status: string;
  edge_function_name: string;
  last_run_at: string | null;
  next_run_at: string | null;
  last_result: string | null;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

interface AutomationRun {
  id: string;
  job_key: string;
  category: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  records_affected: number;
  result_message: string | null;
  error_details: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
}

export function useJobs() {
  const [jobs, setJobs] = useState<ScheduledJob[]>([]);
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = async () => {
    try {
      const { data, error: jobsError } = await supabase
        .from('scheduled_jobs')
        .select('*')
        .order('title');

      if (jobsError) throw jobsError;
      setJobs(data || []);
    } catch (err) {
      console.error('Error loading jobs:', err);
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    }
  };

  const loadRuns = async (limit = 50) => {
    try {
      const { data, error: runsError } = await supabase
        .from('automation_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit);

      if (runsError) throw runsError;
      setRuns(data || []);
    } catch (err) {
      console.error('Error loading runs:', err);
      setError(err instanceof Error ? err.message : 'Failed to load runs');
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    await Promise.all([loadJobs(), loadRuns()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const executeJob = async (jobKey: string): Promise<void> => {
    const job = jobs.find(j => j.job_key === jobKey);
    if (!job?.edge_function_name) {
      throw new Error('Job edge function not configured');
    }

    const runId = crypto.randomUUID();
    const startTime = Date.now();

    try {
      await supabase.from('automation_runs').insert({
        id: runId,
        job_key: jobKey,
        category: job.edge_function_name.replace('run-', '').replace(/-/g, '_'),
        status: 'running',
        started_at: new Date().toISOString(),
        records_affected: 0
      });

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${job.edge_function_name}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        }
      );

      const result = await response.json();
      const duration = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(result.error || 'Job execution failed');
      }

      await supabase.from('automation_runs').update({
        status: 'success',
        completed_at: new Date().toISOString(),
        duration_ms: duration,
        records_affected: result.records_affected || 0,
        result_message: result.message || 'Job completed successfully'
      }).eq('id', runId);

      await supabase.from('scheduled_jobs').update({
        last_run_at: new Date().toISOString(),
        last_result: 'success',
        updated_at: new Date().toISOString()
      }).eq('job_key', jobKey);

    } catch (err) {
      const duration = Date.now() - startTime;
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';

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
      }).eq('job_key', jobKey);

      throw err;
    }
  };

  const pauseJob = async (jobKey: string): Promise<void> => {
    const { error: updateError } = await supabase
      .from('scheduled_jobs')
      .update({
        status: 'paused',
        updated_at: new Date().toISOString()
      })
      .eq('job_key', jobKey);

    if (updateError) throw updateError;
  };

  const resumeJob = async (jobKey: string): Promise<void> => {
    const { error: updateError } = await supabase
      .from('scheduled_jobs')
      .update({
        status: 'active',
        updated_at: new Date().toISOString()
      })
      .eq('job_key', jobKey);

    if (updateError) throw updateError;
  };

  const handleJobAction = async (jobKey: string, action: 'run' | 'pause' | 'resume'): Promise<void> => {
    switch (action) {
      case 'run':
        await executeJob(jobKey);
        break;
      case 'pause':
        await pauseJob(jobKey);
        break;
      case 'resume':
        await resumeJob(jobKey);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  };

  return {
    jobs,
    runs,
    loading,
    error,
    refresh: loadData,
    handleJobAction
  };
}
