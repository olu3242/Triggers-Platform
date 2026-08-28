import { useState, useEffect } from 'react';
import { Users, Zap, Award } from 'lucide-react';
import { useAdvancedVoting } from '../../hooks/useAdvancedVoting';
import { useVoteCredits } from '../../hooks/useVoteCredits';
import { useVoteDelegation } from '../../hooks/useVoteDelegation';
import { CreditWallet } from './CreditWallet';

interface AdvancedVotePanelProps {
  ideaId: string;
  onVoteSuccess?: () => void;
}

export function AdvancedVotePanel({ ideaId, onVoteSuccess }: AdvancedVotePanelProps) {
  const [voteCount, setVoteCount] = useState(1);
  const [showWallet, setShowWallet] = useState(false);
  const [votePreview, setVotePreview] = useState<any>(null);

  const { loading, error, calculateQuadraticCost, calculateVoteInfluence, castVote } = useAdvancedVoting();
  const { credits } = useVoteCredits();
  const { totalDelegatedPower } = useVoteDelegation();

  const quadraticCost = calculateQuadraticCost(voteCount);
  const canAfford = credits ? credits.balance >= quadraticCost : false;

  useEffect(() => {
    const loadPreview = async () => {
      if (credits?.user_id && ideaId) {
        const preview = await calculateVoteInfluence(voteCount, credits.user_id, ideaId);
        setVotePreview(preview);
      }
    };
    loadPreview();
  }, [voteCount, credits, ideaId]);

  const handleVote = async () => {
    const result = await castVote({ ideaId, voteCount });
    if (result.success) {
      setVoteCount(1);
      onVoteSuccess?.();
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-lg font-semibold text-slate-100 mb-4">
        Cast Your Vote
      </h3>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300">Votes to Cast</label>
            <span className="text-sm text-slate-400">
              Cost: {quadraticCost} credits
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={voteCount}
            onChange={(e) => setVoteCount(parseInt(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-slate-500">1</span>
            <span className="text-2xl font-bold text-indigo-400">{voteCount}</span>
            <span className="text-xs text-slate-500">10</span>
          </div>
        </div>

        {votePreview && (
          <div className="space-y-2 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400 flex items-center gap-2">
                <Award className="w-4 h-4" />
                Reputation Multiplier
              </span>
              <span className="text-green-400 font-medium">
                {votePreview.reputationMultiplier}x
              </span>
            </div>

            {votePreview.delegatedPower > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Delegated Power
                </span>
                <span className="text-blue-400 font-medium">
                  +{votePreview.delegatedPower}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-400" />
                  Final Influence
                </span>
                <span className="text-xl font-bold text-indigo-400">
                  {votePreview.finalInfluence.toFixed(1)}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
          <span className="text-sm text-slate-400">Your Credit Balance</span>
          <button
            onClick={() => setShowWallet(!showWallet)}
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
          >
            {credits?.balance || 0} credits
          </button>
        </div>

        {!canAfford && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-sm text-red-300">
              Insufficient credits. You need {quadraticCost - (credits?.balance || 0)} more credits.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          onClick={handleVote}
          disabled={loading || !canAfford}
          className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700
                   disabled:text-slate-500 text-white font-medium rounded-lg transition-colors"
        >
          {loading ? 'Casting Vote...' : 'Submit Vote'}
        </button>

        {totalDelegatedPower > 0 && (
          <div className="text-center text-xs text-slate-500">
            {totalDelegatedPower} {totalDelegatedPower === 1 ? 'person has' : 'people have'} delegated voting power to you
          </div>
        )}
      </div>

      {showWallet && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full">
            <CreditWallet onClose={() => setShowWallet(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
