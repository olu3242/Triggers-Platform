import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface IdeaConviction {
  id: string;
  idea_id: string;
  conviction_score: number;
  double_trigger_threshold: number;
  is_double_triggered: boolean;
  double_trigger_at: string | null;
  trend: string;
  created_at: string;
  updated_at: string;
}

export function useConviction(ideaId?: string) {
  const [conviction, setConviction] = useState<IdeaConviction | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchConviction = async () => {
    if (!ideaId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('idea_conviction')
        .select('*')
        .eq('idea_id', ideaId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        const { data: newConviction, error: insertError } = await supabase
          .from('idea_conviction')
          .insert({
            idea_id: ideaId,
            conviction_score: 0,
            double_trigger_threshold: 2000
          })
          .select()
          .single();

        if (insertError) throw insertError;
        setConviction(newConviction);
      } else {
        setConviction(data);
      }
    } catch (error) {
      console.error('Error fetching conviction:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProgress = (): number => {
    if (!conviction) return 0;
    return Math.min(
      (conviction.conviction_score / conviction.double_trigger_threshold) * 100,
      100
    );
  };

  const isNearTrigger = (): boolean => {
    if (!conviction) return false;
    return (
      conviction.conviction_score >= conviction.double_trigger_threshold * 0.8 &&
      !conviction.is_double_triggered
    );
  };

  useEffect(() => {
    if (ideaId) {
      fetchConviction();
    }
  }, [ideaId]);

  useEffect(() => {
    if (!ideaId) return;

    const channel = supabase
      .channel(`conviction_${ideaId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'idea_conviction',
          filter: `idea_id=eq.${ideaId}`
        },
        () => {
          fetchConviction();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ideaId]);

  return {
    conviction,
    loading,
    progress: getProgress(),
    isNearTrigger: isNearTrigger(),
    refetch: fetchConviction
  };
}

export function useTopConvictionIdeas(limit: number = 10) {
  const [ideas, setIdeas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTopIdeas = async () => {
    try {
      const { data, error } = await supabase
        .from('idea_conviction')
        .select(`
          *,
          idea:ideas (
            id,
            title,
            description,
            submitted_by,
            category,
            created_at,
            is_double_triggered,
            prime_time_status
          )
        `)
        .order('conviction_score', { ascending: false })
        .limit(limit);

      if (error) throw error;
      setIdeas(data || []);
    } catch (error) {
      console.error('Error fetching top conviction ideas:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopIdeas();
  }, [limit]);

  return {
    ideas,
    loading,
    refetch: fetchTopIdeas
  };
}
