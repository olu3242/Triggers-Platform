import { WorkspaceHero } from '../components/workspace/WorkspaceHero';
import { MyTriggersPanel } from '../components/workspace/MyTriggersPanel';
import { Target, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function TriggerOwnerWorkspace() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ triggers: 0, approvals: 0, actions: 0 });

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      const [
        { count: triggersCount },
        { count: approvalsCount },
        { count: actionsCount }
      ] = await Promise.all([
        supabase.from('triggers').select('*', { count: 'exact', head: true }).eq('created_by', user.id).in('stage', ['validation', 'pilot', 'growth', 'deployment']),
        supabase.from('approval_requests').select('*', { count: 'exact', head: true }).eq('requested_by', user.id).in('status', ['pending', 'validated']),
        supabase.from('action_items').select('*', { count: 'exact', head: true }).eq('assigned_to', user.id).in('status', ['open', 'in_progress'])
      ]);

      setStats({
        triggers: triggersCount || 0,
        approvals: approvalsCount || 0,
        actions: actionsCount || 0
      });
    };

    fetchStats();
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-900">
      <WorkspaceHero
        title="Trigger Owner Workspace"
        subtitle="Manage your innovations, track progress, and drive execution"
        icon={<Target className="w-8 h-8 text-purple-400" />}
      />

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Active Triggers</p>
                <p className="text-3xl font-bold text-white">{stats.triggers}</p>
              </div>
              <Target className="w-10 h-10 text-green-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Pending Approvals</p>
                <p className="text-3xl font-bold text-white">{stats.approvals}</p>
              </div>
              <Clock className="w-10 h-10 text-yellow-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Action Items</p>
                <p className="text-3xl font-bold text-white">{stats.actions}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-blue-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MyTriggersPanel />

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              Needs Attention
            </h2>
            <p className="text-slate-400 text-center py-8">
              No items need attention
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
