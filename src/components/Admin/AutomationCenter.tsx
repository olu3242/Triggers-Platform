import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle, Clock, Play, RefreshCw, Workflow, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface RuntimeSummary {
  queued: number;
  running: number;
  succeeded: number;
  retrying: number;
  dead_letter: number;
}

interface RuntimeExecution {
  id: string;
  status: string;
  workflow_version: number;
  attempt: number;
  duration_ms: number | null;
  error_message: string | null;
  correlation_id: string;
  workflow: { name: string; workflow_key: string } | null;
  event: { event_type: string } | null;
}

interface WorkflowDefinition {
  id: string;
  name: string;
  event_type: string;
  version: number;
  enabled: boolean;
}

interface AgentRunRow {
  id: string;
  agent_key: string;
  status: string;
  attempt: number;
  duration_ms: number | null;
  risk_level: string;
  output_payload: Record<string, unknown>;
  correlation_id: string | null;
  started_at: string;
}

const AGENT_ARTIFACTS: Record<string, string> = {
  'atlas-intake': 'TriggerAssessment.v1',
  'evidence-research': 'EvidencePack.v1',
  'pulse-signal': 'CommunitySignalSnapshot.v1',
  'validation-judge': 'ValidationAssessment.v1',
  'sentinel-risk': 'RiskAssessment.v1',
};

const EMPTY_SUMMARY: RuntimeSummary = { queued: 0, running: 0, succeeded: 0, retrying: 0, dead_letter: 0 };

export function AutomationCenter() {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [executions, setExecutions] = useState<RuntimeExecution[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [agentRuns, setAgentRuns] = useState<AgentRunRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRuntime = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [workflowResult, executionResult, agentRunResult] = await Promise.all([
      supabase.from('workflow_definitions').select('id,name,event_type,version,enabled').order('priority').order('name'),
      supabase.from('workflow_executions').select(`
        id,status,workflow_version,attempt,duration_ms,error_message,correlation_id,created_at,
        workflow:workflow_definitions(name,workflow_key),
        event:domain_events(event_type)
      `).order('created_at', { ascending: false }).limit(30),
      supabase.from('agent_runs').select('id,agent_key,status,attempt,duration_ms,risk_level,output_payload,correlation_id,started_at').order('started_at', { ascending: false }).limit(30),
    ]);
    if (workflowResult.error || executionResult.error || agentRunResult.error) {
      const queryError = workflowResult.error || executionResult.error || agentRunResult.error;
      setError(queryError?.message || 'Workflow runtime data is unavailable.');
      setLoading(false);
      return;
    }
    const rows = (executionResult.data || []) as unknown as RuntimeExecution[];
    const nextSummary = { ...EMPTY_SUMMARY };
    for (const row of rows) {
      if (row.status in nextSummary) nextSummary[row.status as keyof RuntimeSummary] += 1;
    }
    setWorkflows((workflowResult.data || []) as WorkflowDefinition[]);
    setExecutions(rows);
    setAgentRuns((agentRunResult.data || []) as AgentRunRow[]);
    setSummary(nextSummary);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRuntime();
  }, [loadRuntime]);

  const runRuntime = async () => {
    setRunning(true);
    setError(null);
    const { error: invokeError } = await supabase.functions.invoke('workflow-runtime', {
      body: { limit: 20 },
    });
    if (invokeError) setError(invokeError.message || 'The runtime worker could not be started.');
    await loadRuntime();
    setRunning(false);
  };

  const controlExecution = async (executionId: string, operation: 'cancel' | 'replay' | 'dry_run') => {
    setBusyId(executionId);
    setError(null);
    const { error: controlError } = operation === 'cancel'
      ? await supabase.rpc('cancel_workflow_execution', { p_execution_id: executionId })
      : await supabase.rpc('replay_workflow_execution', {
          p_execution_id: executionId,
          p_dry_run: operation === 'dry_run',
        });
    if (controlError) setError(controlError.message);
    await loadRuntime();
    setBusyId(null);
  };

  const toggleWorkflow = async (workflow: WorkflowDefinition) => {
    setBusyId(workflow.id);
    setError(null);
    const { error: toggleError } = await supabase.rpc('set_workflow_enabled', {
      p_workflow_id: workflow.id,
      p_enabled: !workflow.enabled,
    });
    if (toggleError) setError(toggleError.message);
    await loadRuntime();
    setBusyId(null);
  };

  if (loading) return <p className="text-slate-400">Loading Workflow OS runtime…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Workflow OS Runtime</h2>
          <p className="text-sm text-slate-400">Event → workflow → action → persisted effect, traceable by correlation ID.</p>
        </div>
        <button type="button" onClick={() => void runRuntime()} disabled={running}
          className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-slate-700">
          {running ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Drain Queue
        </button>
      </div>

      {error && <div role="alert" className="rounded border border-red-500 bg-red-500/10 p-3 text-red-300">{error}</div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Metric label="Enabled Workflows" value={workflows.filter((workflow) => workflow.enabled).length} icon={<Workflow className="h-5 w-5 text-blue-400" />} />
        <Metric label="Queued" value={summary.queued + summary.running} icon={<Clock className="h-5 w-5 text-slate-400" />} />
        <Metric label="Succeeded" value={summary.succeeded} icon={<CheckCircle className="h-5 w-5 text-green-400" />} />
        <Metric label="Retrying" value={summary.retrying} icon={<AlertTriangle className="h-5 w-5 text-yellow-400" />} />
        <Metric label="Dead Letter" value={summary.dead_letter} icon={<XCircle className="h-5 w-5 text-red-400" />} />
      </div>

      <div className="overflow-x-auto rounded border border-slate-700 bg-slate-800">
        <table className="min-w-full text-left text-sm">
          <caption className="p-3 text-left font-semibold text-white">Declarative workflow registry</caption>
          <thead className="border-y border-slate-700 text-slate-400"><tr><th className="p-3">Workflow</th><th className="p-3">Event</th><th className="p-3">Version</th><th className="p-3">State</th><th className="p-3">Control</th></tr></thead>
          <tbody>{workflows.map((workflow) => (
            <tr key={workflow.id} className="border-b border-slate-700/60 text-slate-200">
              <td className="p-3">{workflow.name}</td><td className="p-3 font-mono text-xs">{workflow.event_type}</td><td className="p-3">v{workflow.version}</td>
              <td className="p-3">{workflow.enabled ? 'enabled' : 'disabled'}</td>
              <td className="p-3"><button type="button" disabled={busyId === workflow.id} onClick={() => void toggleWorkflow(workflow)} className="text-xs font-semibold text-blue-300 underline disabled:text-slate-500">{workflow.enabled ? 'Disable' : 'Enable'}</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded border border-slate-700 bg-slate-800">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th className="p-3">Workflow / Version</th><th className="p-3">Event</th>
              <th className="p-3">Status</th><th className="p-3">Attempts</th>
              <th className="p-3">Duration</th><th className="p-3">Correlation</th><th className="p-3">Failure</th><th className="p-3">Controls</th>
            </tr>
          </thead>
          <tbody>
            {executions.map((execution) => (
              <tr key={execution.id} className="border-b border-slate-700/60 text-slate-200">
                <td className="p-3">{execution.workflow?.name || 'Unknown'} / v{execution.workflow_version}</td>
                <td className="p-3 font-mono text-xs">{execution.event?.event_type || 'unknown'}</td>
                <td className="p-3"><Status status={execution.status} /></td>
                <td className="p-3">{execution.attempt}</td>
                <td className="p-3">{execution.duration_ms == null ? '—' : `${execution.duration_ms} ms`}</td>
                <td className="p-3 font-mono text-xs" title={execution.correlation_id}>{execution.correlation_id.slice(0, 8)}…</td>
                <td className="max-w-xs truncate p-3 text-red-300" title={execution.error_message || ''}>{execution.error_message || '—'}</td>
                <td className="p-3"><div className="flex gap-2">
                  {['queued', 'running', 'retrying'].includes(execution.status) ? <button type="button" disabled={busyId === execution.id} onClick={() => void controlExecution(execution.id, 'cancel')} className="text-xs text-red-300 underline">Cancel</button> : null}
                  {['failed', 'dead_letter', 'succeeded', 'cancelled'].includes(execution.status) ? <button type="button" disabled={busyId === execution.id} onClick={() => void controlExecution(execution.id, 'replay')} className="text-xs text-blue-300 underline">Replay</button> : null}
                  <button type="button" disabled={busyId === execution.id} onClick={() => void controlExecution(execution.id, 'dry_run')} className="text-xs text-slate-300 underline">Dry run</button>
                </div></td>
              </tr>
            ))}
            {executions.length === 0 ? <tr><td colSpan={8} className="p-8 text-center text-slate-400">No workflow executions have been recorded.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded border border-slate-700 bg-slate-800">
        <table className="min-w-full text-left text-sm">
          <caption className="p-3 text-left font-semibold text-white">Agent Runs</caption>
          <thead className="border-y border-slate-700 text-slate-400">
            <tr><th className="p-3">Agent</th><th className="p-3">Execution state</th><th className="p-3">Attempts</th><th className="p-3">Artifact</th><th className="p-3">Risk</th><th className="p-3">Policy outcome</th><th className="p-3">Duration</th><th className="p-3">Correlation</th></tr>
          </thead>
          <tbody>
            {agentRuns.map((run) => (
              <tr key={run.id} className="border-b border-slate-700/60 text-slate-200">
                <td className="p-3 font-medium">{run.agent_key}</td>
                <td className="p-3"><Status status={run.status} /></td>
                <td className="p-3">{run.attempt}</td>
                <td className="p-3 font-mono text-xs">{AGENT_ARTIFACTS[run.agent_key] || '—'}</td>
                <td className="p-3">{readString(run.output_payload, 'riskLevel') || run.risk_level}</td>
                <td className="p-3">{readString(run.output_payload, 'decision') || (run.status === 'succeeded' ? 'artifact finalized' : '—')}</td>
                <td className="p-3">{run.duration_ms == null ? '—' : `${run.duration_ms} ms`}</td>
                <td className="p-3 font-mono text-xs" title={run.correlation_id || ''}>{run.correlation_id ? `${run.correlation_id.slice(0, 8)}…` : '—'}</td>
              </tr>
            ))}
            {agentRuns.length === 0 ? <tr><td colSpan={8} className="p-8 text-center text-slate-400">No agent runs have been recorded.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function readString(value: Record<string, unknown>, key: string): string | null {
  return typeof value[key] === 'string' ? value[key] : null;
}

function Metric({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className="rounded border border-slate-700 bg-slate-800 p-4"><div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span>{icon}</div><p className="mt-2 text-2xl font-bold text-white">{value}</p></div>;
}

function Status({ status }: { status: string }) {
  const colors = status === 'succeeded' ? 'bg-green-500/10 text-green-300' : status === 'dead_letter' || status === 'failed' ? 'bg-red-500/10 text-red-300' : status === 'retrying' ? 'bg-yellow-500/10 text-yellow-300' : 'bg-blue-500/10 text-blue-300';
  return <span className={`rounded px-2 py-1 text-xs font-medium ${colors}`}>{status}</span>;
}
