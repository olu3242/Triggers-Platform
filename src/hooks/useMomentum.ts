import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Vote {
  id: string;
  user_id: string;
  idea_id: string;
  vote_type: string;
  created_at: string;
}

interface VoteCounts {
  upward: number;
  tryAgain: number;
  momentum: number;
}

export function useMomentum(ideaId: string) {
  const { user } = useAuth();
  const [myVote, setMyVote] = useState<Vote | null>(null);
  const [voteCounts, setVoteCounts] = useState<VoteCounts>({
    upward: 0,
    tryAgain: 0,
    momentum: 0,
  });
  const [loading, setLoading] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    loadVotes();
    loadMyCounts();
  }, [ideaId, user]);

  async function loadVotes() {
    try {
      const { data, error } = await supabase
        .from('trigger_votes')
        .select('*')
        .eq('idea_id', ideaId);

      if (error) throw error;

      const upward = data?.filter((v) => v.vote_type === 'upward').length || 0;
      const tryAgain = data?.filter((v) => v.vote_type === 'try_again').length || 0;

      setVoteCounts({
        upward,
        tryAgain,
        momentum: upward - tryAgain,
      });
    } catch (error) {
      console.error('Error loading votes:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadMyCounts() {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trigger_votes')
        .select('*')
        .eq('idea_id', ideaId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setMyVote(data);
    } catch (error) {
      console.error('Error loading my vote:', error);
    }
  }

  async function castVote(voteType: 'upward' | 'try_again') {
    if (!user) {
      throw new Error('Must be logged in to vote');
    }

    try {
      if (myVote) {
        if (myVote.vote_type === voteType) {
          const { error } = await supabase
            .from('trigger_votes')
            .delete()
            .eq('id', myVote.id);

          if (error) throw error;
          setMyVote(null);
        } else {
          const { data, error } = await supabase
            .from('trigger_votes')
            .update({ vote_type: voteType })
            .eq('id', myVote.id)
            .select()
            .single();

          if (error) throw error;
          setMyVote(data);
        }
      } else {
        const { data, error } = await supabase
          .from('trigger_votes')
          .insert({
            user_id: user.id,
            idea_id: ideaId,
            vote_type: voteType,
          })
          .select()
          .single();

        if (error) throw error;
        setMyVote(data);

        if (voteType === 'upward') {
          triggerCelebration();
        }
      }

      await loadVotes();
    } catch (error) {
      console.error('Error casting vote:', error);
      throw error;
    }
  }

  function triggerCelebration() {
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 3000);
  }

  return {
    myVote,
    voteCounts,
    loading,
    celebrating,
    castVote,
  };
}
