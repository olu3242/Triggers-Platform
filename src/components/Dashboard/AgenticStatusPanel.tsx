import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, Clock3, ShieldAlert } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type ValidationState = 'pending' | 'validated' | 'needs_evidence' | 'rejected';

interface AgenticStatusPanelProps {
  ideaId: string;
  state: ValidationState;
  confidence: number | null;
  evaluatedAt: string | null;
  summary: Record<string, unknown>;
}

interface AgentRunView {
  agent_key: string;
  status: string;
  attempt: number;
  completed_at: string | null;
}

const agents = [
  ['atlas-intake', 'Atlas'],
  ['evidence-research', 'Evidence'],
  ['pulse-signal', 'Community Pulse'],
  ['validation-judge', 'Validation'],
  ['sentinel-risk', 'Sentinel'],
] as const;

export function AgenticStatusPanel({ ideaId, state, confidence, evaluatedAt, summary }: AgenticStatusPanelProps) {
  const [runs, setRuns] = useState<AgentRunView[]>([]);

  useEffect(() => {
    let current = true;
    void supabase
      .from('agent_runs')
      .select('agent_key,status,attempt,completed_at')
      .eq('entity_type', 'idea')
      .eq('entity_id', ideaId)
      .order('started_at', { ascending: false })
      .then(({ data }) => {
        if (current) setRuns((data || []) as AgentRunView[]);
      });
    return () => { current = false; };
  }, [ideaId]);

  const latest = useMemo(() => new Map(runs.map((run) => [run.agent_key, run])), [runs]);
  const missingEvidence = Array.isArray(summary.missingEvidence) ? summary.missingEvidence.filter((item): item is string => typeof item === 'string') : [];
  const riskFlags = Array.isArray(summary.riskFlags) ? summary.riskFlags.filter((item): item is string => typeof item === 'string') : [];
  const stateStyle = state === 'validated' ? 'text-green-300 border-green-500/30 bg-green-500/10'
    : state === 'rejected' ? 'text-red-300 border-red-500/30 bg-red-500/10'
      : state === 'needs_evidence' ? 'text-amber-200 border-amber-500/30 bg-amber-500/10'
        : 'text-blue-200 border-blue-500/30 bg-blue-500/10';

  return (
    <section className="border-t border-steel pt-8 mt-8" aria-labelledby="agentic-status-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="agentic-status-heading" className="flex items-center gap-2 text-xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            <Bot className="h-5 w-5 text-fire" /> Agentic validation
          </h3>
          <p className="mt-1 text-sm text-mist">Governed analysis is advisory; the Validation Engine owns the durable decision.</p>
        </div>
        <span className={`border px-3 py-1 text-xs font-bold uppercase tracking-wider ${stateStyle}`}>{state.replace('_', ' ')}</span>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-5">
        {agents.map(([key, label]) => {
          const run = latest.get(key);
          return (
            <div key={key} className="border border-graphite bg-steel/30 p-3">
              <div className="flex items-center gap-2 text-sm font-bold text-bone">
                {run?.status === 'succeeded' ? <CheckCircle2 className="h-4 w-4 text-green-400" /> : <Clock3 className="h-4 w-4 text-dim" />}
                {label}
              </div>
              <p className="mt-1 text-xs capitalize text-mist">{run?.status || (state === 'pending' ? 'queued' : 'recorded')}</p>
              {run?.attempt ? <p className="text-[11px] text-dim">Attempt {run.attempt}</p> : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Confidence" value={confidence == null ? 'Pending' : `${Math.round(confidence * 100)}%`} />
        <Metric label="Evidence gaps" value={String(missingEvidence.length)} />
        <Metric label="Last evaluated" value={evaluatedAt ? new Date(evaluatedAt).toLocaleString() : 'Pending'} />
      </div>

      {missingEvidence.length > 0 ? (
        <div className="mt-4 border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <p className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" /> Missing evidence</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">{missingEvidence.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      ) : null}
      {riskFlags.length > 0 ? (
        <div className="mt-3 border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <p className="flex items-center gap-2 font-bold"><ShieldAlert className="h-4 w-4" /> Risk flags</p>
          <p className="mt-2">{riskFlags.join(', ')}</p>
        </div>
      ) : null}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="border border-graphite bg-steel/30 p-3"><p className="text-xs uppercase tracking-wider text-dim">{label}</p><p className="mt-1 text-sm text-bone">{value}</p></div>;
}
