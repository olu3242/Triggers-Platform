import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { AlertOctagon, CheckCircle, Clock } from 'lucide-react';

interface Escalation {
  id: string;
  escalation_type: string;
  title: string;
  severity: string;
  status: string;
  assigned_role: string;
  created_at: string;
}

export function EscalationsManagement() {
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [filter, setFilter] = useState<string>('open');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEscalations();
  }, [filter]);

  const fetchEscalations = async () => {
    let query = supabase
      .from('escalations')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    setEscalations(data || []);
    setLoading(false);
  };

  const handleResolve = async (id: string, status: string) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/resolve-escalation`;
    await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ escalation_id: id, status }),
    });
    fetchEscalations();
  };

  if (loading) {
    return <div className="text-slate-400">Loading escalations...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <AlertOctagon className="w-6 h-6 text-red-400" />
          Escalations Management
        </h2>
        <div className="flex gap-2">
          {['all', 'open', 'acknowledged', 'resolved'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === status
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-700/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Title</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Type</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Severity</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Status</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Role</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Created</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {escalations.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                  No escalations found
                </td>
              </tr>
            ) : (
              escalations.map((escalation) => (
                <tr key={escalation.id} className="hover:bg-slate-700/30">
                  <td className="px-6 py-4 text-sm text-white">{escalation.title}</td>
                  <td className="px-6 py-4 text-sm text-slate-300">
                    {escalation.escalation_type.replace(/_/g, ' ')}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      escalation.severity === 'critical' ? 'bg-red-500/20 text-red-300' :
                      escalation.severity === 'high' ? 'bg-orange-500/20 text-orange-300' :
                      'bg-yellow-500/20 text-yellow-300'
                    }`}>
                      {escalation.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      escalation.status === 'open' ? 'bg-red-500/20 text-red-300' :
                      escalation.status === 'acknowledged' ? 'bg-yellow-500/20 text-yellow-300' :
                      'bg-green-500/20 text-green-300'
                    }`}>
                      {escalation.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">{escalation.assigned_role}</td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {new Date(escalation.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {escalation.status === 'open' && (
                        <button
                          onClick={() => handleResolve(escalation.id, 'acknowledged')}
                          className="text-yellow-400 hover:text-yellow-300 transition-colors"
                          title="Acknowledge"
                        >
                          <Clock className="w-5 h-5" />
                        </button>
                      )}
                      {escalation.status !== 'resolved' && (
                        <button
                          onClick={() => handleResolve(escalation.id, 'resolved')}
                          className="text-green-400 hover:text-green-300 transition-colors"
                          title="Resolve"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
