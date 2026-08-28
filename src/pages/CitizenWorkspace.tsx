import { WorkspaceHero } from '../components/workspace/WorkspaceHero';
import { MyIdeasPanel } from '../components/workspace/MyIdeasPanel';
import { Heart, Trophy, Bell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function CitizenWorkspace() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ ideas: 0, supported: 0, reputation: 0 });

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      const [
        { count: ideasCount },
        { data: votesData },
        { data: userData }
      ] = await Promise.all([
        supabase.from('triggers').select('*', { count: 'exact', head: true }).eq('created_by', user.id),
        supabase.from('votes').select('trigger_id').eq('user_id', user.id),
        supabase.from('users').select('reputation_score').eq('id', user.id).single()
      ]);

      setStats({
        ideas: ideasCount || 0,
        supported: votesData?.length || 0,
        reputation: userData?.reputation_score || 0
      });
    };

    fetchStats();
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-900">
      <WorkspaceHero
        title="Citizen Workspace"
        subtitle="Submit ideas, support innovations, and make an impact in your community"
        icon={<Heart className="w-8 h-8 text-blue-400" />}
      />

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">My Ideas</p>
                <p className="text-3xl font-bold text-white">{stats.ideas}</p>
              </div>
              <Heart className="w-10 h-10 text-blue-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Supported</p>
                <p className="text-3xl font-bold text-white">{stats.supported}</p>
              </div>
              <Trophy className="w-10 h-10 text-green-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Reputation</p>
                <p className="text-3xl font-bold text-white">{stats.reputation}</p>
              </div>
              <Bell className="w-10 h-10 text-purple-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MyIdeasPanel />

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Bell className="w-5 h-5 text-yellow-400" />
              Recent Activity
            </h2>
            <p className="text-slate-400 text-center py-8">
              Activity feed coming soon
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
