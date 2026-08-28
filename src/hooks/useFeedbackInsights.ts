import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface FeedbackInsight {
  category: string;
  count: number;
  percentage: number;
  sample_feedback: string | null;
}

export function useFeedbackInsights(ideaId: string) {
  const [insights, setInsights] = useState<FeedbackInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: rpcError } = await supabase
        .rpc('get_idea_feedback_insights', { target_idea_id: ideaId });

      if (rpcError) throw rpcError;

      setInsights(data || []);
    } catch (err) {
      console.error('Error fetching feedback insights:', err);
      setError(err instanceof Error ? err.message : 'Failed to load insights');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ideaId) {
      fetchInsights();
    }
  }, [ideaId]);

  return {
    insights,
    loading,
    error,
    refresh: fetchInsights,
  };
}
