import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Target, Users, ChevronRight } from 'lucide-react';

interface Trigger {
  id: string;
  title: string;
  stage: string;
  category: string;
  squad_status: string | null;
  created_at: string;
}

export function MyTriggersPanel() {
  const { user } = useAuth();
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchTriggers = async () => {
      const { data } = await supabase
        .from('triggers')
        .select('id, title, stage, category, squad_status, created_at')
        .eq('created_by', user.id)
        .in('stage', ['validation', 'pilot', 'growth', 'deployment'])
        .order('created_at', { ascending: false })
        .limit(10);

      setTriggers(data || []);
      setLoading(false);
    };

    fetchTriggers();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <p className="text-slate-400">Loading your triggers...</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-green-400" />
          My Active Triggers
        </h2>
        <span className="text-sm text-slate-400">{triggers.length} active</span>
      </div>

      <div className="space-y-3">
        {triggers.length === 0 ? (
          <div className="text-center py-8">
            <Target className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No active triggers yet</p>
          </div>
        ) : (
          triggers.map((trigger) => (
            <div
              key={trigger.id}
              className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">
                  {trigger.title}
                </h3>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className={`px-2 py-1 rounded font-medium ${
                  trigger.stage === 'validation' ? 'bg-blue-500/20 text-blue-300' :
                  trigger.stage === 'pilot' ? 'bg-green-500/20 text-green-300' :
                  trigger.stage === 'growth' ? 'bg-purple-500/20 text-purple-300' :
                  'bg-orange-500/20 text-orange-300'
                }`}>
                  {trigger.stage}
                </span>
                <span className="text-slate-400">{trigger.category}</span>
                {trigger.squad_status && (
                  <div className="flex items-center gap-1 text-slate-400">
                    <Users className="w-3 h-3" />
                    {trigger.squad_status}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
