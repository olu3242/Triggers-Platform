import { CheckCircle, Circle, Flag } from 'lucide-react';
import { useMilestones } from '../../hooks/useMilestones';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface MilestonesPanelProps {
  triggerId: string;
  userId: string;
}

export default function MilestonesPanel({ triggerId, userId }: MilestonesPanelProps) {
  const { openMilestones, completedMilestones, loading, error, completeMilestone } =
    useMilestones(triggerId);

  const handleComplete = async (milestoneId: string) => {
    try {
      await completeMilestone(milestoneId, userId);
    } catch (err) {
      console.error('Failed to complete milestone:', err);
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

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Milestones</h2>
        <span className="text-sm text-slate-400">
          {completedMilestones.length} / {openMilestones.length + completedMilestones.length}{' '}
          complete
        </span>
      </div>

      {openMilestones.length === 0 && completedMilestones.length === 0 ? (
        <div className="text-center py-8">
          <Flag className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No milestones yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {openMilestones.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
                Active
              </h3>
              {openMilestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="bg-slate-800/50 rounded-lg border border-slate-700/50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <Circle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-medium text-white">{milestone.title}</h4>
                      {milestone.description && (
                        <p className="text-sm text-slate-400 mt-1">{milestone.description}</p>
                      )}
                      {milestone.stage_name && (
                        <span className="inline-block mt-2 px-2 py-0.5 text-xs text-slate-400 bg-slate-700/50 rounded-full">
                          {milestone.stage_name}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleComplete(milestone.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                    >
                      Mark Complete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {completedMilestones.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
                Completed
              </h3>
              {completedMilestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="bg-slate-800/30 rounded-lg border border-slate-700/30 p-4 opacity-75"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-medium text-white">{milestone.title}</h4>
                      {milestone.completed_at && (
                        <p className="text-xs text-slate-500 mt-1">
                          Completed {new Date(milestone.completed_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
