import { CheckCircle, XCircle, Clock, AlertTriangle, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';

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

interface AutomationLogsProps {
  runs: AutomationRun[];
  onRefresh: () => void;
}

export default function AutomationLogs({ runs, onRefresh }: AutomationLogsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const categories = ['all', ...Array.from(new Set(runs.map(r => r.category)))];
  const statuses = ['all', 'success', 'failed', 'running'];

  const filteredRuns = runs.filter(run => {
    if (selectedCategory !== 'all' && run.category !== selectedCategory) return false;
    if (selectedStatus !== 'all' && run.status !== selectedStatus) return false;
    return true;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-rose-400" />;
      case 'running':
        return <Clock className="w-4 h-4 text-blue-400 animate-pulse" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string }> = {
      success: { bg: 'bg-emerald-500/10', text: 'text-emerald-300' },
      failed: { bg: 'bg-rose-500/10', text: 'text-rose-300' },
      running: { bg: 'bg-blue-500/10', text: 'text-blue-300' }
    };

    const style = styles[status] || { bg: 'bg-slate-500/10', text: 'text-slate-300' };

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${style.bg} ${style.text} text-xs font-medium`}>
        {getStatusIcon(status)}
        <span className="capitalize">{status}</span>
      </span>
    );
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return '—';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Automation Logs</h3>
            <p className="text-sm text-slate-400 mt-1">Recent automation run history</p>
          </div>
          <button
            onClick={onRefresh}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg transition-colors"
          >
            Refresh
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map(cat => (
                <option key={cat} value={cat} className="capitalize">
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {statuses.map(status => (
              <option key={status} value={status} className="capitalize">
                {status === 'all' ? 'All Statuses' : status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-800/50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Job
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Category
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Started
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Duration
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Affected
              </th>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                Result
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {filteredRuns.map((run) => (
              <tr key={run.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-5 py-4">
                  <div className="text-sm font-medium text-white">{run.job_key}</div>
                </td>
                <td className="px-5 py-4">
                  <span className="px-2 py-1 bg-slate-700/50 text-slate-300 text-xs rounded capitalize">
                    {run.category}
                  </span>
                </td>
                <td className="px-5 py-4">
                  {getStatusBadge(run.status)}
                </td>
                <td className="px-5 py-4">
                  <div className="text-sm text-slate-300">
                    {format(new Date(run.started_at), 'MMM d, h:mm a')}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-sm text-slate-300">
                    {formatDuration(run.duration_ms)}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-sm font-medium text-slate-300">
                    {run.records_affected}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-sm text-slate-300 max-w-xs truncate">
                    {run.result_message || '—'}
                  </div>
                  {run.error_details && (
                    <div className="text-xs text-rose-400 mt-1">
                      Error details available
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredRuns.length === 0 && (
          <div className="p-8 text-center">
            <Clock className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No automation logs found</p>
            <p className="text-sm text-slate-500 mt-1">
              {selectedCategory !== 'all' || selectedStatus !== 'all'
                ? 'Try adjusting your filters'
                : 'Logs will appear here when jobs run'}
            </p>
          </div>
        )}
      </div>

      {filteredRuns.length > 0 && (
        <div className="p-4 border-t border-slate-700/50 bg-slate-800/30">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">
              Showing {filteredRuns.length} of {runs.length} runs
            </span>
            <div className="flex items-center gap-4 text-slate-400">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>{runs.filter(r => r.status === 'success').length} succeeded</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-400" />
                <span>{runs.filter(r => r.status === 'failed').length} failed</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
