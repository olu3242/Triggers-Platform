import { Zap, Sparkles, TrendingUp, Users } from 'lucide-react';

interface CelebrationBannerProps {
  type: 'trigger_activated' | 'trending' | 'milestone';
  title: string;
  description: string;
  momentum?: number;
  upwardTriggers?: number;
}

export default function CelebrationBanner({
  type,
  title,
  description,
  momentum,
  upwardTriggers,
}: CelebrationBannerProps) {
  const getConfig = () => {
    switch (type) {
      case 'trigger_activated':
        return {
          gradient: 'from-yellow-500/20 via-amber-500/20 to-orange-500/20',
          border: 'border-yellow-500/50',
          icon: <Zap className="w-8 h-8 text-yellow-400" />,
          badge: 'ACTIVATED',
          badgeBg: 'bg-yellow-500/30 border-yellow-400/50 text-yellow-200',
        };
      case 'trending':
        return {
          gradient: 'from-orange-500/20 via-red-500/20 to-pink-500/20',
          border: 'border-orange-500/50',
          icon: <TrendingUp className="w-8 h-8 text-orange-400" />,
          badge: 'TRENDING',
          badgeBg: 'bg-orange-500/30 border-orange-400/50 text-orange-200',
        };
      case 'milestone':
        return {
          gradient: 'from-emerald-500/20 via-teal-500/20 to-cyan-500/20',
          border: 'border-emerald-500/50',
          icon: <Users className="w-8 h-8 text-emerald-400" />,
          badge: 'MILESTONE',
          badgeBg: 'bg-emerald-500/30 border-emerald-400/50 text-emerald-200',
        };
    }
  };

  const config = getConfig();

  return (
    <div className={`bg-gradient-to-r ${config.gradient} backdrop-blur-sm border ${config.border} rounded-xl p-6 mb-6 relative overflow-hidden`}>
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIuNSIgb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30"></div>

      <div className="relative">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
              {config.icon}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 border rounded-full text-xs font-bold tracking-wider ${config.badgeBg}`}>
                <Sparkles className="w-3.5 h-3.5" />
                {config.badge}
              </span>
              {momentum !== undefined && (
                <span className="text-white/70 text-sm font-medium">
                  {momentum > 0 ? '+' : ''}{momentum} Momentum
                </span>
              )}
            </div>

            <h3 className="text-xl font-bold text-white mb-2">
              {title}
            </h3>

            <p className="text-gray-200 text-sm leading-relaxed mb-3">
              {description}
            </p>

            {upwardTriggers !== undefined && (
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  <span className="text-white text-sm font-medium">
                    {upwardTriggers} Upward Triggers
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
