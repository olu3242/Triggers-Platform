import { useConviction } from '../../hooks/useConviction';

interface ConvictionMeterProps {
  ideaId: string;
  showDetails?: boolean;
}

export function ConvictionMeter({ ideaId, showDetails = true }: ConvictionMeterProps) {
  const { conviction, progress, isNearTrigger, loading } = useConviction(ideaId);

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-slate-700 rounded w-full"></div>
      </div>
    );
  }

  if (!conviction) return null;

  const getBarColor = () => {
    if (conviction.is_double_triggered) return 'bg-indigo-500';
    if (isNearTrigger) return 'bg-orange-500';
    return 'bg-slate-600';
  };

  const getTrendIcon = () => {
    if (conviction.trend === 'rising') return '↗';
    if (conviction.trend === 'falling') return '↘';
    return '→';
  };

  return (
    <div className="space-y-2">
      {showDetails && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-300 font-medium">
            Conviction Score
          </span>
          <span className="text-slate-400">
            {conviction.conviction_score.toFixed(0)} / {conviction.double_trigger_threshold}
          </span>
        </div>
      )}

      <div className="relative">
        <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${getBarColor()} ${
              conviction.is_double_triggered ? 'animate-pulse' : ''
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {conviction.is_double_triggered && (
          <div className="absolute -top-1 -right-1 text-2xl">
            🔵
          </div>
        )}
      </div>

      {showDetails && (
        <div className="flex items-center justify-between text-xs">
          <span className={`flex items-center gap-1 ${
            conviction.is_double_triggered
              ? 'text-indigo-400'
              : isNearTrigger
              ? 'text-orange-400'
              : 'text-slate-500'
          }`}>
            {getTrendIcon()} {conviction.trend}
          </span>
          <span className="text-slate-500">
            {progress.toFixed(1)}%
          </span>
        </div>
      )}

      {conviction.is_double_triggered && (
        <div className="mt-2 px-3 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
          <p className="text-sm text-indigo-300 font-medium">
            🚀 Double Trigger Activated
          </p>
        </div>
      )}

      {isNearTrigger && !conviction.is_double_triggered && (
        <div className="mt-2 px-3 py-2 bg-orange-500/10 border border-orange-500/20 rounded-lg">
          <p className="text-sm text-orange-300">
            🔥 Almost at Double Trigger!
          </p>
        </div>
      )}
    </div>
  );
}
