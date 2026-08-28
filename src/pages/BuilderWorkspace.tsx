import { WorkspaceHero } from '../components/workspace/WorkspaceHero';
import { MyTasksPanel } from '../components/workspace/MyTasksPanel';
import { Wrench, Users, Calendar, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function BuilderWorkspace() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ squads: 0, tasks: 0, reminders: 0 });

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      const [
        { data: squadMembers },
        { count: tasksCount },
        { count: remindersCount }
      ] = await Promise.all([
        supabase.from('squad_members').select('squad_id').eq('user_id', user.id),
        supabase.from('squad_tasks').select('*', { count: 'exact', head: true }).eq('assigned_user_id', user.id).in('status', ['open', 'in_progress']),
        supabase.from('reminders').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'pending')
      ]);

      setStats({
        squads: squadMembers?.length || 0,
        tasks: tasksCount || 0,
        reminders: remindersCount || 0
      });
    };

    fetchStats();
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-900">
      <WorkspaceHero
        title="Builder Workspace"
        subtitle="Collaborate with your squads, complete tasks, and bring innovations to life"
        icon={<Wrench className="w-8 h-8 text-green-400" />}
      />

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">My Squads</p>
                <p className="text-3xl font-bold text-white">{stats.squads}</p>
              </div>
              <Users className="w-10 h-10 text-blue-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Active Tasks</p>
                <p className="text-3xl font-bold text-white">{stats.tasks}</p>
              </div>
              <Calendar className="w-10 h-10 text-green-400 opacity-20" />
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Reminders</p>
                <p className="text-3xl font-bold text-white">{stats.reminders}</p>
              </div>
              <AlertCircle className="w-10 h-10 text-yellow-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MyTasksPanel />

          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              Squad Invites
            </h2>
            <p className="text-slate-400 text-center py-8">
              No pending invites
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
