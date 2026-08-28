import { useEffect, useState } from 'react';
import { CheckCircle, TrendingUp, Trophy, Zap, Sparkles } from 'lucide-react';

interface CelebrationToastProps {
  type: 'milestone' | 'trending' | 'activated' | 'reputation';
  title: string;
  message: string;
  reputation?: number;
  onClose: () => void;
  duration?: number;
}

export default function CelebrationToast({
  type,
  title,
  message,
  reputation,
  onClose,
  duration = 5000,
}: CelebrationToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    setTimeout(() => setIsVisible(true), 10);

    const timer = setTimeout(() => {
      setIsLeaving(true);
      setTimeout(onClose, 300);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'milestone':
        return <CheckCircle className="w-6 h-6 text-emerald-400" />;
      case 'trending':
        return <TrendingUp className="w-6 h-6 text-orange-400" />;
      case 'activated':
        return <Zap className="w-6 h-6 text-yellow-400" />;
      case 'reputation':
        return <Trophy className="w-6 h-6 text-amber-400" />;
    }
  };

  const getGradient = () => {
    switch (type) {
      case 'milestone':
        return 'from-emerald-500/20 to-teal-500/20 border-emerald-500/50';
      case 'trending':
        return 'from-orange-500/20 to-red-500/20 border-orange-500/50';
      case 'activated':
        return 'from-yellow-500/20 to-amber-500/20 border-yellow-500/50';
      case 'reputation':
        return 'from-amber-500/20 to-yellow-500/20 border-amber-500/50';
    }
  };

  return (
    <div
      className={`fixed top-4 right-4 z-50 transition-all duration-300 ${
        isVisible && !isLeaving ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      }`}
    >
      <div
        className={`bg-gradient-to-br ${getGradient()} backdrop-blur-sm border rounded-lg p-4 shadow-xl max-w-md`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {getIcon()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-white text-sm">{title}</h3>
              {reputation && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/30 border border-amber-400/50 rounded-full text-amber-200 text-xs font-medium">
                  <Sparkles className="w-3 h-3" />
                  +{reputation}
                </span>
              )}
            </div>
            <p className="text-gray-200 text-sm leading-relaxed">{message}</p>
          </div>
          <button
            onClick={() => {
              setIsLeaving(true);
              setTimeout(onClose, 300);
            }}
            className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
