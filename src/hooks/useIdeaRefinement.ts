import { useState } from 'react';

interface RefinementSuggestion {
  keyPoints: string[];
  fullAnalysis: string;
}

interface RefinementResponse {
  success: boolean;
  refinement: RefinementSuggestion;
  idea: {
    id: string;
    title: string;
    description: string;
    category: string;
    impact_score: number | null;
    try_again_count: number;
  };
}

export function useIdeaRefinement() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refinement, setRefinement] = useState<RefinementSuggestion | null>(null);

  const getRefinementSuggestions = async (ideaId: string): Promise<RefinementSuggestion | null> => {
    setLoading(true);
    setError(null);
    setRefinement(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(
        `${supabaseUrl}/functions/v1/refine-idea`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({ idea_id: ideaId }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get refinement suggestions');
      }

      const data: RefinementResponse = await response.json();

      if (data.success && data.refinement) {
        setRefinement(data.refinement);
        return data.refinement;
      }

      return null;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error getting refinement suggestions:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    getRefinementSuggestions,
    refinement,
    loading,
    error,
  };
}
