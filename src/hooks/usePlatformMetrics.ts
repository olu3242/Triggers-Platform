import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface PlatformMetrics {
  totalIdeas: number;
  totalVotes: number;
  totalTriggers: number;
  totalCreators: number;
  loading: boolean;
  error: string | null;
}

export function usePlatformMetrics() {
  const [metrics, setMetrics] = useState<PlatformMetrics>({
    totalIdeas: 0,
    totalVotes: 0,
    totalTriggers: 0,
    totalCreators: 0,
    loading: true,
    error: null,
  });

  useEffect(() => {
    async function fetchMetrics() {
      try {
        const [ideasResult, votesResult, triggersResult, creatorsResult] = await Promise.all([
          supabase.from('ideas').select('id', { count: 'exact', head: true }),
          supabase.from('votes').select('id', { count: 'exact', head: true }),
          supabase.from('triggers').select('id', { count: 'exact', head: true }),
          supabase.from('ideas').select('created_by', { count: 'exact', head: false }).then(
            result => {
              if (result.data) {
                const uniqueCreators = new Set(result.data.map(item => item.created_by));
                return { count: uniqueCreators.size };
              }
              return { count: 0 };
            }
          ),
        ]);

        setMetrics({
          totalIdeas: ideasResult.count || 0,
          totalVotes: votesResult.count || 0,
          totalTriggers: triggersResult.count || 0,
          totalCreators: creatorsResult.count || 0,
          loading: false,
          error: null,
        });
      } catch (err) {
        console.error('Error fetching platform metrics:', err);
        setMetrics(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load metrics',
        }));
      }
    }

    fetchMetrics();
  }, []);

  return metrics;
}
