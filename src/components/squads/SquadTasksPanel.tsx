import { CheckCircle, Circle, Clock, AlertCircle } from 'lucide-react';
import { useSquadTasks } from '../../hooks/useSquadTasks';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface SquadTasksPanelProps {
  triggerId: string;
  userId: string;
}

export default function SquadTasksPanel({ triggerId, userId }: SquadTasksPanelProps) {
  const { myTasks, teamTasks, loading, error, updateTaskStatus } = useSquadTasks(
    triggerId,
    userId
  );

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await updateTaskStatus(taskId, newStatus);
    } catch (err) {
      console.error('Failed to update task status:', err);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'medium':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'low':
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'done':
        return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case 'in_progress':
        return <Clock className="w-5 h-5 text-blue-400" />;
      case 'open':
        return <Circle className="w-5 h-5 text-slate-400" />;
      default:
        return <AlertCircle className="w-5 h-5 text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6">
        <LoadingSpinner size="md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-6">
        <p className="text-rose-300">{error}</p>
      </div>
    );
  }

  const renderTaskList = (tasks: any[], title: string) => {
    if (tasks.length === 0) return null;

    return (
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-slate-800/50 rounded-lg border border-slate-700/50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                  {getStatusIcon(task.status)}
                  <div className="flex-1">
                    <h4 className="font-medium text-white">{task.title}</h4>
                    {task.description && (
                      <p className="text-sm text-slate-400 mt-1">{task.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`px-2 py-0.5 text-xs rounded-full border ${getPriorityColor(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                      {task.role_name && (
                        <span className="px-2 py-0.5 text-xs text-slate-400 bg-slate-700/50 rounded-full">
                          {task.role_name}
                        </span>
                      )}
                      {task.task_type && (
                        <span className="px-2 py-0.5 text-xs text-slate-500 bg-slate-800/50 rounded-full">
                          {task.task_type}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {task.assigned_user_id === userId && task.status !== 'done' && (
                  <div className="flex gap-2">
                    {task.status === 'open' && (
                      <button
                        onClick={() => handleStatusChange(task.id, 'in_progress')}
                        className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                      >
                        Start
                      </button>
                    )}
                    {task.status === 'in_progress' && (
                      <button
                        onClick={() => handleStatusChange(task.id, 'done')}
                        className="px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Squad Tasks</h2>
        <span className="text-sm text-slate-400">
          {myTasks.filter((t) => t.status !== 'done').length} active tasks
        </span>
      </div>

      {myTasks.length === 0 && teamTasks.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-slate-400">No tasks assigned yet.</p>
        </div>
      ) : (
        <>
          {renderTaskList(
            myTasks.filter((t) => t.status !== 'done'),
            'My Tasks'
          )}
          {renderTaskList(
            teamTasks.filter((t) => t.status !== 'done'),
            'Team Tasks'
          )}
          {renderTaskList(
            [...myTasks, ...teamTasks].filter((t) => t.status === 'done'),
            'Completed'
          )}
        </>
      )}
    </div>
  );
}
