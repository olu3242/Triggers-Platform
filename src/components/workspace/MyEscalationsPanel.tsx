import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { AlertOctagon, Clock } from 'lucide-react';

interface Escalation {
  id: string;
  escalation_type: string;
  title: string;
  severity: string;
  status: string;
  created_at: string;
}

export function MyEscalationsPanel() {
  const { user } = useAuth();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchEscalations = async () => {
      const { data } = await supabase
        .from('escalations')
        .select('id, escalation_type, title, severity, status, created_at')
        .eq('assigned_user_id', user.id)
        .in('status', ['open', 'acknowledged'])
        .order('created_at', { ascending: false })
        .limit(10);

      setEscalations(data || []);
      setLoading(false);
    };

    fetchEscalations();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <p className="text-slate-400">Loading escalations...</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-red-400" />
          My Escalations
        </h2>
        <span className="text-sm text-slate-400">{escalations.length} open</span>
      </div>

      <div className="space-y-3">
        {escalations.length === 0 ? (
          <div className="text-center py-8">
            <AlertOctagon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No open escalations</p>
          </div>
        ) : (
          escalations.map((escalation) => (
            <div
              key={escalation.id}
              className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors border-l-4 border-red-500"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-white">{escalation.title}</h3>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  escalation.severity === 'critical' ? 'bg-red-500/20 text-red-300' :
                  escalation.severity === 'high' ? 'bg-orange-500/20 text-orange-300' :
                  'bg-yellow-500/20 text-yellow-300'
                }`}>
                  {escalation.severity}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="capitalize">{escalation.escalation_type.replace(/_/g, ' ')}</span>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(escalation.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
