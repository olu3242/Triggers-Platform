import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckSquare, Clock, AlertTriangle } from 'lucide-react';

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  squad_id: string;
}

export function MyTasksPanel() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchTasks = async () => {
      const { data } = await supabase
        .from('squad_tasks')
        .select('id, title, status, priority, due_date, squad_id')
        .eq('assigned_user_id', user.id)
        .in('status', ['open', 'in_progress'])
        .order('due_date', { ascending: true, nullsFirst: false })
        .limit(10);

      setTasks(data || []);
      setLoading(false);
    };

    fetchTasks();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <p className="text-slate-400">Loading your tasks...</p>
      </div>
    );
  }

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-blue-400" />
          My Tasks
        </h2>
        <span className="text-sm text-slate-400">{tasks.length} active</span>
      </div>

      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="text-center py-8">
            <CheckSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No active tasks. Great job!</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-white">{task.title}</h3>
                {isOverdue(task.due_date) && (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                )}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className={`px-2 py-1 rounded font-medium ${
                  task.status === 'open' ? 'bg-slate-600 text-slate-200' :
                  'bg-blue-500/20 text-blue-300'
                }`}>
                  {task.status}
                </span>
                {task.due_date && (
                  <div className={`flex items-center gap-1 ${
                    isOverdue(task.due_date) ? 'text-red-400' : 'text-slate-400'
                  }`}>
                    <Clock className="w-3 h-3" />
                    {new Date(task.due_date).toLocaleDateString()}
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
