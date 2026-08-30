import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { FunctionAuthError, authenticateRequest, requireAdmin } from '../_shared/auth.ts';
import {
  conditionsMatch,
  exponentialBackoffSeconds,
  safeRuntimeError,
  withTimeout,
} from '../_shared/workflowRuntime.ts';
import { runAgenticValidationSlice } from '../_shared/agenticOs.ts';
import { corsHeaders } from '../_shared/cors.ts';

interface RuntimeRequest {
  limit?: number;
  execution_id?: string;
}

interface Execution {
  id: string;
  workflow_id: string;
  event_id: string;
  correlation_id: string;
  attempt: number;
  max_attempts: number;
  dry_run: boolean;
  started_at?: string | null;
}

interface Action {
  id: string;
  action_key: string;
  action_type: string;
  action_order: number;
  configuration: Record<string, unknown>;
  conditions: Record<string, unknown>;
  retry_policy: {
    max_attempts?: number;
    base_delay_seconds?: number;
    max_delay_seconds?: number;
  };
}

Deno.serve(async (req: Request) => {
  const responseHeaders = corsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: responseHeaders });

  const runStarted = Date.now();
  let runId: string | null = null;
  try {
    const identity = await authenticateRequest(req, true);
    if (!identity.internal) await requireAdmin(identity.service, identity.user);
    const body = (await req.json().catch(() => ({}))) as RuntimeRequest;
    const workerId = `workflow-runtime:${crypto.randomUUID()}`;
    const limit = Math.min(Math.max(body.limit || 20, 1), 100);

    const { data: run, error: runError } = await identity.service
      .from('automation_runs')
      .insert({
        job_key: 'workflow-runtime',
        category: 'workflow_os',
        status: 'running',
        metadata: { worker_id: workerId, requested_execution_id: body.execution_id || null },
      })
      .select('id')
      .single();
    if (runError) throw runError;
    runId = run.id;

    let executions: Execution[] = [];
    if (body.execution_id) {
      const { data, error } = await identity.service
        .from('workflow_executions')
        .select('*')
        .eq('id', body.execution_id)
        .in('status', ['queued', 'retrying'])
        .lte('available_at', new Date().toISOString())
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const { data: claimed, error: claimError } = await identity.service
          .from('workflow_executions')
          .update({
            status: 'running',
            attempt: data.attempt + 1,
            lease_owner: workerId,
            lease_expires_at: new Date(Date.now() + 60_000).toISOString(),
            started_at: data.started_at || new Date().toISOString(),
          })
          .eq('id', data.id)
          .in('status', ['queued', 'retrying'])
          .select()
          .maybeSingle();
        if (claimError) throw claimError;
        if (claimed) executions = [claimed as Execution];
      }
    } else {
      const { data, error } = await identity.service.rpc('claim_workflow_executions', {
        p_worker_id: workerId,
        p_limit: limit,
        p_lease_seconds: 60,
      });
      if (error) throw error;
      executions = (data || []) as Execution[];
    }

    const results: Array<{ execution_id: string; status: string; error?: string }> = [];
    for (const execution of executions) {
      const { data: event, error: eventError } = await identity.service
        .from('domain_events').select('*').eq('id', execution.event_id).single();
      const { data: workflow, error: workflowError } = await identity.service
        .from('workflow_definitions').select('*').eq('id', execution.workflow_id).single();
      const { data: actions, error: actionsError } = await identity.service
        .from('workflow_actions').select('*').eq('workflow_id', execution.workflow_id)
        .order('action_order', { ascending: true });

      if (eventError || workflowError || actionsError) {
        const failure = eventError || workflowError || actionsError;
        await failExecution(identity.service, execution, null, failure);
        results.push({ execution_id: execution.id, status: 'failed', error: safeRuntimeError(failure).message });
        continue;
      }

      const conditionInput = { event, payload: event.payload, metadata: event.metadata };
      if (!conditionsMatch(conditionInput, workflow.conditions)) {
        await identity.service.from('workflow_executions').update({
          status: 'succeeded', completed_at: new Date().toISOString(),
          duration_ms: Date.now() - new Date(execution.started_at || Date.now()).getTime(),
          lease_owner: null, lease_expires_at: null,
        }).eq('id', execution.id);
        results.push({ execution_id: execution.id, status: 'succeeded' });
        await markEventIfComplete(identity.service, execution.event_id);
        continue;
      }

      let executionFailed = false;
      for (const action of (actions || []) as Action[]) {
        if (!conditionsMatch(conditionInput, action.conditions)) {
          await upsertActionRun(identity.service, execution, action, 'skipped', { reason: 'conditions_not_met' });
          continue;
        }

        const actionStarted = Date.now();
        await upsertActionRun(identity.service, execution, action, 'running', {});
        try {
          const actionPromise = action.action_type === 'run_agentic_validation_slice'
            ? runAgenticValidationSlice({ service: identity.service, execution, event })
            : identity.service.rpc('execute_workflow_action', {
                p_execution_id: execution.id,
                p_action_id: action.id,
              }).then(({ data, error }: { data: unknown; error: unknown }) => {
                if (error) throw error;
                return data;
              });
          const data = await withTimeout(
            actionPromise,
            Math.min(Math.max((workflow.timeout_seconds || 30) * 1000, 1000), 900_000),
          );
          await identity.service.from('workflow_action_runs').update({
            status: 'succeeded', output: data || {}, completed_at: new Date().toISOString(),
            duration_ms: Date.now() - actionStarted, error_code: null, error_message: null,
          }).eq('execution_id', execution.id).eq('action_id', action.id);
          await identity.service.from('workflow_executions').update({
            current_action: action.action_order, updated_at: new Date().toISOString(),
          }).eq('id', execution.id);
        } catch (error) {
          await failExecution(identity.service, execution, action, error);
          results.push({ execution_id: execution.id, status: 'retrying_or_dead_letter', error: safeRuntimeError(error).message });
          executionFailed = true;
          break;
        }
      }

      if (!executionFailed) {
        const completedAt = new Date();
        await identity.service.from('workflow_executions').update({
          status: 'succeeded', completed_at: completedAt.toISOString(),
          duration_ms: completedAt.getTime() - new Date(execution.started_at || completedAt).getTime(),
          lease_owner: null, lease_expires_at: null, error_code: null, error_message: null,
        }).eq('id', execution.id);
        await markEventIfComplete(identity.service, execution.event_id);
        results.push({ execution_id: execution.id, status: 'succeeded' });
      }
    }

    await identity.service.from('automation_runs').update({
      status: 'success', completed_at: new Date().toISOString(), duration_ms: Date.now() - runStarted,
      records_affected: results.length, result_message: `Processed ${results.length} workflow execution(s)`,
      metadata: { worker_id: workerId, results },
    }).eq('id', runId);

    return json({ ok: true, worker_id: workerId, claimed: executions.length, results }, 200, responseHeaders);
  } catch (error) {
    const failure = safeRuntimeError(error);
    if (runId) {
      const identity = await authenticateRequest(req, true).catch(() => null);
      if (identity) await identity.service.from('automation_runs').update({
        status: 'failed', completed_at: new Date().toISOString(), duration_ms: Date.now() - runStarted,
        result_message: failure.message, error_details: failure,
      }).eq('id', runId);
    }
    const status = error instanceof FunctionAuthError ? error.status : 500;
    return json({ ok: false, error: failure.message, code: failure.code }, status, responseHeaders);
  }
});

async function upsertActionRun(service: any, execution: Execution, action: Action, status: string, output: unknown) {
  const { error } = await service.from('workflow_action_runs').upsert({
    execution_id: execution.id,
    action_id: action.id,
    status,
    attempt: execution.attempt,
    idempotency_key: `execution:${execution.id}:action:${action.id}`,
    started_at: status === 'running' ? new Date().toISOString() : null,
    completed_at: status === 'skipped' ? new Date().toISOString() : null,
    output,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'execution_id,action_id' });
  if (error) throw error;
}

async function failExecution(service: any, execution: Execution, action: Action | null, error: unknown) {
  const failure = safeRuntimeError(error);
  const retryPolicy = action?.retry_policy || {};
  const maxAttempts = Math.min(retryPolicy.max_attempts || execution.max_attempts || 3, execution.max_attempts || 3);
  const exhausted = execution.attempt >= maxAttempts;
  const delaySeconds = exponentialBackoffSeconds(
    execution.attempt,
    retryPolicy.base_delay_seconds || 5,
    retryPolicy.max_delay_seconds || 300,
  );
  const now = new Date();

  if (action) await service.from('workflow_action_runs').update({
    status: exhausted ? 'failed' : 'retrying',
    completed_at: exhausted ? now.toISOString() : null,
    error_code: failure.code, error_message: failure.message,
    available_at: new Date(now.getTime() + delaySeconds * 1000).toISOString(),
    updated_at: now.toISOString(),
  }).eq('execution_id', execution.id).eq('action_id', action.id);

  await service.from('workflow_executions').update({
    status: exhausted ? 'dead_letter' : 'retrying',
    available_at: new Date(now.getTime() + delaySeconds * 1000).toISOString(),
    completed_at: exhausted ? now.toISOString() : null,
    error_code: failure.code, error_message: failure.message,
    lease_owner: null, lease_expires_at: null, updated_at: now.toISOString(),
  }).eq('id', execution.id).eq('status', 'running');

  if (exhausted) {
    await service.from('workflow_dead_letters').upsert({
      execution_id: execution.id, event_id: execution.event_id,
      workflow_id: execution.workflow_id, correlation_id: execution.correlation_id,
      attempts: execution.attempt, error_code: failure.code, error_message: failure.message,
      failure_context: { action_id: action?.id || null, action_key: action?.action_key || null },
    }, { onConflict: 'execution_id' });
    await service.from('domain_events').update({
      status: 'failed', processed_at: new Date().toISOString(),
    }).eq('id', execution.event_id);
  }
}

async function markEventIfComplete(service: any, eventId: string) {
  const { count, error } = await service.from('workflow_executions')
    .select('id', { count: 'exact', head: true }).eq('event_id', eventId)
    .in('status', ['queued', 'running', 'retrying']);
  if (error) throw error;
  if (count === 0) await service.from('domain_events').update({
    status: 'processed', processed_at: new Date().toISOString(),
  }).eq('id', eventId);
}

function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}
