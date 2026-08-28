import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface VoteCounts {
  upward: number;
  try_again: number;
  momentum: number;
}

export function useVoteMomentum(ideaId?: string, triggerId?: string) {
  const [voteCounts, setVoteCounts] = useState<VoteCounts>({
    upward: 0,
    try_again: 0,
    momentum: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ideaId && !triggerId) {
      setLoading(false);
      return;
    }

    loadVoteCounts();

    const channel = supabase
      .channel(`votes:${ideaId || triggerId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'trigger_votes',
          filter: ideaId ? `idea_id=eq.${ideaId}` : `trigger_id=eq.${triggerId}`,
        },
        () => {
          loadVoteCounts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ideaId, triggerId]);

  async function loadVoteCounts() {
    try {
      const query = supabase
        .from('trigger_votes')
        .select('vote_type');

      if (ideaId) {
        query.eq('idea_id', ideaId);
      } else if (triggerId) {
        query.eq('trigger_id', triggerId);
      }

      const { data, error } = await query;

      if (error) throw error;

      const upward = data?.filter((v) => v.vote_type === 'upward').length || 0;
      const try_again = data?.filter((v) => v.vote_type === 'try_again').length || 0;

      setVoteCounts({
        upward,
        try_again,
        momentum: upward - try_again,
      });
    } catch (error) {
      console.error('Error loading vote counts:', error);
    } finally {
      setLoading(false);
    }
  }

  return { voteCounts, loading, refresh: loadVoteCounts };
}
