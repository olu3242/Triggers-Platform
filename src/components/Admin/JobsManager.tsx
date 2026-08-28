import { useState } from 'react';
import { Play, Pause, RotateCw, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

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
}

interface JobsManagerProps {
  jobs: ScheduledJob[];
  onJobAction: (jobKey: string, action: 'run' | 'pause' | 'resume') => Promise<void>;
  onRefresh: () => void;
}

export default function JobsManager({ jobs, onJobAction, onRefresh }: JobsManagerProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleAction = async (jobKey: string, action: 'run' | 'pause' | 'resume') => {
    try {
      setLoading(`${jobKey}-${action}`);
      await onJobAction(jobKey, action);
      onRefresh();
    } finally {
      setLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
      active: {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-300',
        icon: <CheckCircle className="w-3 h-3" />
      },
      paused: {
        bg: 'bg-amber-500/10',
        text: 'text-amber-300',
        icon: <Pause className="w-3 h-3" />
      },
      disabled: {
        bg: 'bg-slate-500/10',
        text: 'text-slate-400',
        icon: <XCircle className="w-3 h-3" />
      }
    };

    const style = styles[status] || styles.disabled;

    return (
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${style.bg} ${style.text} text-xs font-medium`}>
        {style.icon}
        <span className="capitalize">{status}</span>
      </div>
    );
  };

  const getResultBadge = (result: string | null) => {
    if (!result) return <span className="text-xs text-slate-500">Never run</span>;

    const styles: Record<string, { bg: string; text: string }> = {
      success: { bg: 'bg-emerald-500/10', text: 'text-emerald-300' },
      failed: { bg: 'bg-rose-500/10', text: 'text-rose-300' },
      pending: { bg: 'bg-blue-500/10', text: 'text-blue-300' }
    };

    const style = styles[result] || styles.pending;

    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${style.bg} ${style.text} capitalize`}>
        {result}
      </span>
    );
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Scheduled Jobs</h3>
          <p className="text-sm text-slate-400 mt-1">Monitor and control automation jobs</p>
        </div>
        <button
          onClick={onRefresh}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          title="Refresh jobs"
        >
          <RotateCw className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-800/50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Job
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Frequency
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Last Run
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Result
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {jobs.map((job) => (
              <tr key={job.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-5 py-4">
                  <div>
                    <div className="text-sm font-medium text-white">{job.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{job.job_key}</div>
                    {job.description && (
                      <div className="text-xs text-slate-500 mt-1">{job.description}</div>
                    )}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-1.5 text-sm text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="capitalize">{job.frequency}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  {getStatusBadge(job.status)}
                </td>
                <td className="px-5 py-4">
                  {job.last_run_at ? (
                    <div className="text-sm text-slate-300">
                      {format(new Date(job.last_run_at), 'MMM d, h:mm a')}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Never</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  {getResultBadge(job.last_result)}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleAction(job.job_key, 'run')}
                      disabled={loading === `${job.job_key}-run`}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Play className="w-3 h-3" />
                      {loading === `${job.job_key}-run` ? 'Running...' : 'Run Now'}
                    </button>

                    {job.status === 'active' ? (
                      <button
                        onClick={() => handleAction(job.job_key, 'pause')}
                        disabled={loading === `${job.job_key}-pause`}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-600/50 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Pause className="w-3 h-3" />
                        Pause
                      </button>
                    ) : job.status === 'paused' ? (
                      <button
                        onClick={() => handleAction(job.job_key, 'resume')}
                        disabled={loading === `${job.job_key}-resume`}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3" />
                        Resume
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {jobs.length === 0 && (
          <div className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No scheduled jobs found</p>
          </div>
        )}
      </div>
    </div>
  );
}
