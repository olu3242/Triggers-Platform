import { useState } from 'react';
import { TrendingUp, RotateCcw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface VoteButtonsProps {
  ideaId?: string;
  triggerId?: string;
  onVoteSuccess?: () => void;
}

export function VoteButtons({ ideaId, triggerId, onVoteSuccess }: VoteButtonsProps) {
  const { user } = useAuth();
  const [voting, setVoting] = useState(false);
  const [userVote, setUserVote] = useState<'upward' | 'try_again' | null>(null);

  const handleVote = async (voteType: 'upward' | 'try_again') => {
    if (!user || voting) return;

    try {
      setVoting(true);

      const { error } = await supabase.from('trigger_votes').insert({
        user_id: user.id,
        idea_id: ideaId || null,
        trigger_id: triggerId || null,
        vote_type: voteType,
      });

      if (error) throw error;

      setUserVote(voteType);
      onVoteSuccess?.();
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="flex items-center space-x-3">
      <button
        onClick={() => handleVote('upward')}
        disabled={voting || userVote !== null}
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
        disabled={voting || userVote !== null}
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
  );
}
