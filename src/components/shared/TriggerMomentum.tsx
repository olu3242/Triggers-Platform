import { useState } from 'react';
import { ArrowUp, RotateCcw, Zap, Sparkles } from 'lucide-react';
import { useMomentum } from '../../hooks/useMomentum';
import { LoadingSpinner } from './LoadingSpinner';

interface TriggerMomentumProps {
  ideaId: string;
  impactScore?: number;
}

export function TriggerMomentum({ ideaId, impactScore = 0 }: TriggerMomentumProps) {
  const { myVote, voteCounts, loading, celebrating, castVote } = useMomentum(ideaId);
  const [showToast, setShowToast] = useState(false);

  const handleUpwardTrigger = async () => {
    try {
      await castVote('upward');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleTryAgainTrigger = async () => {
    try {
      await castVote('try_again');
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="sm" />
      </div>
    );
  }

  const momentumPercent = Math.min(100, Math.max(0, (voteCounts.momentum / 50) * 100));
  const isActivated = voteCounts.momentum >= 50 && impactScore >= 70;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={handleUpwardTrigger}
          className={`relative group p-6 border transition-all ${
            myVote?.vote_type === 'upward'
              ? 'bg-fire border-fire text-ink'
              : 'bg-steel border-graphite text-bone hover:border-fire hover:bg-steel/80'
          }`}
        >
          <div className="flex flex-col items-center space-y-3">
            <div className={`p-3 rounded-full transition-all ${
              myVote?.vote_type === 'upward'
                ? 'bg-ink'
                : 'bg-charcoal group-hover:bg-fire/20'
            }`}>
              <ArrowUp className={`h-6 w-6 transition-transform group-hover:scale-110 ${
                myVote?.vote_type === 'upward' ? 'text-fire' : 'text-fire'
              }`} />
            </div>
            <div className="text-center">
              <p className="font-barlow-condensed font-bold text-sm uppercase tracking-wider mb-1">
                Upward Trigger
              </p>
              <p className="text-2xl font-barlow-condensed font-black">
                {voteCounts.upward}
              </p>
            </div>
          </div>
          {celebrating && myVote?.vote_type === 'upward' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Sparkles className="h-8 w-8 text-fire animate-pulse" />
            </div>
          )}
        </button>

        <button
          onClick={handleTryAgainTrigger}
          className={`group p-6 border transition-all ${
            myVote?.vote_type === 'try_again'
              ? 'bg-ember border-ember text-ink'
              : 'bg-steel border-graphite text-bone hover:border-ember hover:bg-steel/80'
          }`}
        >
          <div className="flex flex-col items-center space-y-3">
            <div className={`p-3 rounded-full transition-all ${
              myVote?.vote_type === 'try_again'
                ? 'bg-ink'
                : 'bg-charcoal group-hover:bg-ember/20'
            }`}>
              <RotateCcw className={`h-6 w-6 transition-transform group-hover:rotate-180 duration-500 ${
                myVote?.vote_type === 'try_again' ? 'text-ember' : 'text-ember'
              }`} />
            </div>
            <div className="text-center">
              <p className="font-barlow-condensed font-bold text-sm uppercase tracking-wider mb-1">
                Try Again Trigger
              </p>
              <p className="text-2xl font-barlow-condensed font-black">
                {voteCounts.tryAgain}
              </p>
            </div>
          </div>
        </button>
      </div>

      <div className="bg-charcoal p-6 border border-steel">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Momentum Score
          </h4>
          <span className={`text-3xl font-barlow-condensed font-black ${
            voteCounts.momentum > 0 ? 'text-fire' : voteCounts.momentum < 0 ? 'text-ember' : 'text-mist'
          }`}>
            {voteCounts.momentum}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-dim font-barlow">
            <span>Momentum Meter</span>
            <span>{Math.round(momentumPercent)}%</span>
          </div>
          <div className="h-3 bg-steel border border-graphite overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isActivated ? 'bg-fire animate-pulse' : 'bg-fire'
              }`}
              style={{ width: `${momentumPercent}%` }}
            />
          </div>
          <p className="text-xs text-dim font-barlow">
            {isActivated ? (
              <span className="text-fire font-bold flex items-center space-x-1">
                <Zap className="h-3 w-3 fill-fire" />
                <span>TRIGGER ACTIVATED</span>
              </span>
            ) : (
              `${Math.max(0, 50 - voteCounts.momentum)} momentum points to activation`
            )}
          </p>
        </div>
      </div>

      {isActivated && (
        <div className="bg-fire text-ink p-6 border border-fire animate-pulse">
          <div className="flex items-center space-x-3">
            <Zap className="h-8 w-8 fill-ink" />
            <div>
              <h4 className="font-barlow-condensed font-black text-xl uppercase tracking-wider">
                Trigger Activated
              </h4>
              <p className="font-barlow text-sm">
                This idea has reached momentum threshold and is ready for execution
              </p>
            </div>
          </div>
        </div>
      )}

      {showToast && (
        <div className="fixed bottom-8 right-8 z-50 bg-fire text-ink p-4 border border-ink shadow-lg animate-fadeUp">
          <div className="flex items-center space-x-3">
            <Sparkles className="h-6 w-6" />
            <div>
              <p className="font-barlow-condensed font-bold uppercase tracking-wider">
                Upward Trigger Activated!
              </p>
              <p className="text-sm font-barlow">
                Builders are cheering this idea forward
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
