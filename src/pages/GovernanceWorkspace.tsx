import { WorkspaceHero } from '../components/workspace/WorkspaceHero';
import { MyEscalationsPanel } from '../components/workspace/MyEscalationsPanel';
import { Shield, FileCheck, AlertOctagon, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function GovernanceWorkspace() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ reviews: 0, escalations: 0, risks: 0 });

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      const [
        { count: reviewsCount },
        { count: escalationsCount },
        { count: risksCount }
      ] = await Promise.all([
        supabase.from('approval_requests').select('*', { count: 'exact', head: true }).eq('approval_type', 'governance').in('status', ['pending', 'validated']),
        supabase.from('escalations').select('*', { count: 'exact', head: true }).eq('assigned_role', 'governance_reviewer').in('status', ['open', 'acknowledged']),
        supabase.from('portfolio_risk_alerts').select('*', { count: 'exact', head: true }).eq('severity', 'critical').eq('status', 'open')
      ]);

      setStats({
        reviews: reviewsCount || 0,
        escalations: escalationsCount || 0,
        risks: risksCount || 0
      });
    };

    fetchStats();
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-900">
      <WorkspaceHero
        title="Governance Workspace"
        subtitle="Review compliance items, manage risks, and ensure platform integrity"
        icon={<Shield className="w-8 h-8 text-blue-400" />}
      />

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Pending Reviews</p>
                <p className="text-3xl font-bold text-white">{stats.reviews}</p>
              </div>
              <FileCheck className="w-10 h-10 text-blue-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Open Escalations</p>
                <p className="text-3xl font-bold text-white">{stats.escalations}</p>
              </div>
              <AlertOctagon className="w-10 h-10 text-red-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Critical Risks</p>
                <p className="text-3xl font-bold text-white">{stats.risks}</p>
              </div>
              <Clock className="w-10 h-10 text-orange-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MyEscalationsPanel />

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-blue-400" />
              Governance Items
            </h2>
            <p className="text-slate-400 text-center py-8">
              No pending governance reviews
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
