import { useState, useEffect } from 'react';
import { Clock, Users, Building2, Eye } from 'lucide-react';
import { usePrimeTime } from '../../hooks/usePrimeTime';

interface PrimeTimeBannerProps {
  ideaId: string;
}

export function PrimeTimeBanner({ ideaId }: PrimeTimeBannerProps) {
  const { event, timeUntilStart, isLive, isPending } = usePrimeTime(ideaId);
  const [countdown, setCountdown] = useState<string>('');

  useEffect(() => {
    const updateCountdown = () => {
      if (!isPending) return;

      const total = timeUntilStart;
      const hours = Math.floor(total / (1000 * 60 * 60));
      const minutes = Math.floor((total % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((total % (1000 * 60)) / 1000);

      setCountdown(
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [timeUntilStart, isPending]);

  if (!event || (!isLive && !isPending)) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-6 border border-indigo-500">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="text-3xl animate-pulse">🚀</div>
            <h3 className="text-xl font-bold text-white">
              {isLive ? 'LIVE NOW: Prime Time Spotlight' : 'Prime Time Spotlight Scheduled'}
            </h3>
          </div>
          <p className="text-indigo-100">
            {event.idea?.title}
          </p>
        </div>

        {isPending && (
          <div className="text-right">
            <div className="text-sm text-indigo-200 mb-1">Starts In</div>
            <div className="text-3xl font-mono font-bold text-white">
              {countdown}
            </div>
          </div>
        )}

        {isLive && (
          <div className="px-4 py-2 bg-red-500 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              <span className="text-sm font-bold text-white">LIVE</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-white/10 backdrop-blur rounded-lg p-3">
          <div className="flex items-center gap-2 text-white mb-1">
            <Users className="w-4 h-4" />
            <span className="text-sm">Builders</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {event.builders_interested}
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur rounded-lg p-3">
          <div className="flex items-center gap-2 text-white mb-1">
            <Building2 className="w-4 h-4" />
            <span className="text-sm">Sponsors</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {event.sponsors_viewing}
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur rounded-lg p-3">
          <div className="flex items-center gap-2 text-white mb-1">
            <Eye className="w-4 h-4" />
            <span className="text-sm">Watching</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {event.viewers_count}
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="flex-1 py-3 px-4 bg-white text-indigo-600 font-bold rounded-lg
                         hover:bg-indigo-50 transition-colors">
          {isLive ? 'Watch Live Pitch' : 'Set Reminder'}
        </button>
        <button className="flex-1 py-3 px-4 bg-indigo-700 text-white font-medium rounded-lg
                         hover:bg-indigo-800 transition-colors">
          Join Squad
        </button>
        <button className="flex-1 py-3 px-4 bg-indigo-700 text-white font-medium rounded-lg
                         hover:bg-indigo-800 transition-colors">
          Sponsor Idea
        </button>
      </div>
    </div>
  );
}
