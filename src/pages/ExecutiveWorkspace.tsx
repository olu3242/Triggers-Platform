import { WorkspaceHero } from '../components/workspace/WorkspaceHero';
import { MyEscalationsPanel } from '../components/workspace/MyEscalationsPanel';
import { BarChart3, TrendingUp, AlertTriangle, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function ExecutiveWorkspace() {
  const [stats, setStats] = useState({
    healthScore: 0,
    openRisks: 0,
    pendingDecisions: 0,
    recentReports: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      const [
        { data: latestHealth },
        { count: risksCount },
        { count: decisionsCount },
        { count: reportsCount }
      ] = await Promise.all([
        supabase.from('portfolio_health_snapshots').select('health_score').order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('portfolio_risk_alerts').select('*', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('approval_requests').select('*', { count: 'exact', head: true }).in('status', ['pending', 'validated']),
        supabase.from('board_reports').select('*', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      ]);

      setStats({
        healthScore: latestHealth?.health_score || 0,
        openRisks: risksCount || 0,
        pendingDecisions: decisionsCount || 0,
        recentReports: reportsCount || 0
      });
    };

    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-slate-900">
      <WorkspaceHero
        title="Executive Workspace"
        subtitle="Monitor platform health, review insights, and make strategic decisions"
        icon={<BarChart3 className="w-8 h-8 text-blue-400" />}
      />

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Health Score</p>
                <p className="text-3xl font-bold text-white">{stats.healthScore}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-green-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Open Risks</p>
                <p className="text-3xl font-bold text-white">{stats.openRisks}</p>
              </div>
              <AlertTriangle className="w-10 h-10 text-red-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Decisions Needed</p>
                <p className="text-3xl font-bold text-white">{stats.pendingDecisions}</p>
              </div>
              <FileText className="w-10 h-10 text-yellow-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Recent Reports</p>
                <p className="text-3xl font-bold text-white">{stats.recentReports}</p>
              </div>
              <BarChart3 className="w-10 h-10 text-blue-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MyEscalationsPanel />

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Recent Reports
            </h2>
            <p className="text-slate-400 text-center py-8">
              No recent reports
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
