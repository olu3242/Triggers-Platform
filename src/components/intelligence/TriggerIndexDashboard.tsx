import { TrendingUp, TrendingDown, Minus, Zap } from 'lucide-react';
import { useTriggerIndex } from '../../hooks/useTriggerIndex';

export function TriggerIndexDashboard() {
  const { sectors, loading } = useTriggerIndex();

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-slate-800 rounded-xl p-6 animate-pulse">
            <div className="h-6 bg-slate-700 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Zap className="w-7 h-7 text-indigo-400" />
            Trigger Index
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time innovation sector rankings based on community validation
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {sectors.map((sector) => {
          const getTrendIcon = () => {
            if (sector.change_percentage > 0) return <TrendingUp className="w-4 h-4 text-green-400" />;
            if (sector.change_percentage < 0) return <TrendingDown className="w-4 h-4 text-red-400" />;
            return <Minus className="w-4 h-4 text-slate-400" />;
          };

          const getTrendColor = () => {
            if (sector.change_percentage > 0) return 'text-green-400';
            if (sector.change_percentage < 0) return 'text-red-400';
            return 'text-slate-400';
          };

          return (
            <div
              key={sector.id}
              className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-indigo-500
                       transition-all hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{sector.sector?.icon}</div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-400">
                        #{sector.rank}
                      </span>
                      <h3 className="text-lg font-semibold text-slate-100">
                        {sector.sector?.name}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                      {sector.sector?.description}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-bold text-indigo-400">
                    {sector.index_score.toFixed(0)}
                  </div>
                  <div className={`text-xs flex items-center gap-1 justify-end mt-1 ${getTrendColor()}`}>
                    {getTrendIcon()}
                    <span>
                      {sector.change_percentage > 0 ? '+' : ''}
                      {sector.change_percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {sector.metrics && (
                <div className="grid grid-cols-4 gap-4 pt-4 border-t border-slate-700">
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Conviction</div>
                    <div className="text-sm font-medium text-slate-200">
                      {sector.metrics.total_conviction.toFixed(0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Credits</div>
                    <div className="text-sm font-medium text-slate-200">
                      {sector.metrics.credits_spent}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Triggers</div>
                    <div className="text-sm font-medium text-indigo-400">
                      {sector.metrics.double_triggers}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Ideas</div>
                    <div className="text-sm font-medium text-slate-200">
                      {sector.metrics.idea_count}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sectors.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          No sector data available yet
        </div>
      )}
    </div>
  );
}
