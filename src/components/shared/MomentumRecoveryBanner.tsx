import { Sparkles, TrendingUp } from 'lucide-react';

interface MomentumRecoveryBannerProps {
  show: boolean;
  refinedAt?: string;
}

export default function MomentumRecoveryBanner({ show, refinedAt }: MomentumRecoveryBannerProps) {
  if (!show) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-cyan-500/20 backdrop-blur-sm border border-emerald-500/50 rounded-xl p-5 mb-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIuNSIgb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30"></div>

      <div className="relative flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className="p-3 bg-emerald-500/20 backdrop-blur-sm rounded-xl border border-emerald-400/50">
            <TrendingUp className="w-6 h-6 text-emerald-300" />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-emerald-300" />
            <h3 className="text-lg font-barlow-condensed font-bold text-emerald-100 uppercase tracking-wide">
              Refined and Back in Momentum
            </h3>
          </div>

          <p className="text-emerald-200/90 font-barlow text-sm leading-relaxed mb-3">
            This idea has been improved and resubmitted for community review. The momentum counter has been reset to give the refined version a fair chance to build support.
          </p>

          <div className="flex items-center gap-4 text-xs text-emerald-300/80">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="font-barlow-condensed font-medium">Ready for new momentum</span>
            </div>
            {refinedAt && (
              <span className="font-barlow">
                Refined {new Date(refinedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
