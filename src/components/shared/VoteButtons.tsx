import { useEffect, useState } from 'react';
import { TrendingUp, RotateCcw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { castCommunitySignal, retractCommunitySignal, type CommunitySignal } from '../../services/growthEngines';

interface VoteButtonsProps {
  ideaId?: string;
  triggerId?: string;
  onVoteSuccess?: () => void;
}

export function VoteButtons({ ideaId, triggerId, onVoteSuccess }: VoteButtonsProps) {
  const { user } = useAuth();
  const [voting, setVoting] = useState(false);
  const [userVote, setUserVote] = useState<'upward' | 'try_again' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || (!ideaId && !triggerId)) return;

    const loadExistingVote = async () => {
      let query = supabase
        .from('trigger_votes')
        .select('vote_type')
        .eq('user_id', user.id);

      query = ideaId ? query.eq('idea_id', ideaId) : query.eq('trigger_id', triggerId);
      const { data, error: queryError } = await query.maybeSingle();

      if (queryError) {
        setError(queryError.message);
      } else {
        setUserVote(data?.vote_type === 'upward' || data?.vote_type === 'try_again' ? data.vote_type : null);
      }
    };

    void loadExistingVote();
  }, [ideaId, triggerId, user]);

  const handleVote = async (voteType: CommunitySignal) => {
    if (!user || voting) return;

    try {
      setVoting(true);
      setError(null);

      if (!ideaId) throw new Error('Community signals require an idea');
      if (userVote === voteType) {
        await retractCommunitySignal(ideaId);
        setUserVote(null);
      } else {
        await castCommunitySignal(ideaId, voteType);
        setUserVote(voteType);
      }
      onVoteSuccess?.();
    } catch (error) {
      console.error('Error voting:', error);
      setError(error instanceof Error ? error.message : 'Unable to save your vote');
    } finally {
      setVoting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center space-x-3">
      <button
        onClick={() => handleVote('upward')}
        disabled={voting || !user}
        aria-pressed={userVote === 'upward'}
        aria-label={userVote === 'upward' ? 'Retract Upward Trigger' : 'Cast Upward Trigger'}
        className={`flex items-center space-x-2 px-4 py-2 border transition-all font-barlow-condensed font-bold uppercase tracking-wide ${
          userVote === 'upward'
            ? 'bg-green-600 border-green-500 text-white'
            : 'border-green-700 text-green-400 hover:bg-green-900/30 hover:border-green-600'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <TrendingUp className="h-4 w-4" />
        <span>Upward Trigger</span>
      </button>
      <button
        onClick={() => handleVote('try_again')}
        disabled={voting || !user}
        aria-pressed={userVote === 'try_again'}
        aria-label={userVote === 'try_again' ? 'Retract Try Again Trigger' : 'Cast Try Again Trigger'}
        className={`flex items-center space-x-2 px-4 py-2 border transition-all font-barlow-condensed font-bold uppercase tracking-wide ${
          userVote === 'try_again'
            ? 'bg-amber-600 border-amber-500 text-white'
            : 'border-amber-700 text-amber-400 hover:bg-amber-900/30 hover:border-amber-600'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <RotateCcw className="h-4 w-4" />
        <span>Try Again Trigger</span>
      </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-ember">{error}</p>}
    </div>
  );
}
